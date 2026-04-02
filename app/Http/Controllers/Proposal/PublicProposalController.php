<?php

namespace App\Http\Controllers\Proposal;

use App\Contract\Proposal\ProposalContract;
use App\Http\Controllers\Controller;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PublicProposalController extends Controller
{
    protected ProposalContract $service;

    public function __construct(ProposalContract $service)
    {
        $this->service = $service;
    }

    public function show($token)
    {
        $this->service->markAsViewed($token);
        $proposal = $this->service->findByToken($token);

        if ($proposal instanceof \Exception) {
            abort(404);
        }

        $proposal->makeHidden(['total_estimated_hours', 'total_estimated_cost', 'estimated_margin', 'estimated_margin_percentage']);
        $proposal->items->each(fn ($item) => $item->makeHidden(['estimated_hours', 'cost_rate']));
        $proposal->unsetRelation('versions');

        return Inertia::render('proposal/public', [
            'proposal' => $proposal,
        ]);
    }

    public function accept($token)
    {
        $data = $this->service->accept($token);

        if ($data instanceof \Exception) {
            return back()->withErrors(['errors' => $data->getMessage()]);
        }

        return back();
    }

    public function reject(Request $request, $token)
    {
        $request->validate([
            'rejection_reason' => ['nullable', 'string'],
        ]);

        $data = $this->service->reject($token, $request->input('rejection_reason'));

        if ($data instanceof \Exception) {
            return back()->withErrors(['errors' => $data->getMessage()]);
        }

        return back();
    }

    public function downloadPdf($token)
    {
        $proposal = $this->service->findByToken($token);

        if ($proposal instanceof \Exception) {
            abort(404);
        }

        $proposal->makeHidden(['total_estimated_hours', 'total_estimated_cost', 'estimated_margin', 'estimated_margin_percentage']);
        $proposal->items->each(fn ($item) => $item->makeHidden(['estimated_hours', 'cost_rate']));

        $pdf = Pdf::loadView('pdf.proposal', ['proposal' => $proposal]);

        return $pdf->download("proposal-{$proposal->code}.pdf");
    }
}
