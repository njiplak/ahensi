<?php

namespace App\Http\Controllers\Contract;

use App\Contract\Contract\ContractContract;
use App\Http\Controllers\Controller;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PublicContractController extends Controller
{
    protected ContractContract $service;

    public function __construct(ContractContract $service)
    {
        $this->service = $service;
    }

    public function show($token)
    {
        $this->service->markAsViewed($token);
        $contract = $this->service->findByToken($token);

        if ($contract instanceof \Exception) {
            abort(404);
        }

        return Inertia::render('contract/public', [
            'contract' => $contract,
        ]);
    }

    public function sign(Request $request, $token)
    {
        $request->validate([
            'signed_by' => ['required', 'string', 'max:255'],
        ]);

        $data = $this->service->sign($token, $request->input('signed_by'));

        if ($data instanceof \Exception) {
            return back()->withErrors(['errors' => $data->getMessage()]);
        }

        return back();
    }

    public function downloadPdf($token)
    {
        $contract = $this->service->findByToken($token);

        if ($contract instanceof \Exception) {
            abort(404);
        }

        $pdf = Pdf::loadView('pdf.contract', ['contract' => $contract]);

        return $pdf->download("contract-{$contract->code}.pdf");
    }
}
