<?php

namespace App\Http\Controllers\CreditNote;

use App\Http\Controllers\Controller;
use App\Models\CreditNote;
use App\Models\Invoice;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Spatie\QueryBuilder\AllowedFilter;
use Spatie\QueryBuilder\AllowedSort;
use Spatie\QueryBuilder\QueryBuilder;

class CreditNoteController extends Controller
{
    public function index()
    {
        return Inertia::render('credit-note/index');
    }

    public function fetch(): JsonResponse
    {
        $data = QueryBuilder::for(CreditNote::class)
            ->with(['invoice:id,code,title', 'client:id,name'])
            ->allowedFilters([
                AllowedFilter::partial('code'),
                AllowedFilter::exact('status'),
                AllowedFilter::exact('client_id'),
            ])
            ->allowedSorts([
                AllowedSort::field('code'),
                AllowedSort::field('amount'),
                AllowedSort::field('status'),
                AllowedSort::field('issue_date'),
                AllowedSort::field('created_at'),
            ])
            ->defaultSort('-created_at')
            ->paginate(request()->get('per_page', 10));

        return response()->json($data);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'code' => ['required', 'string', 'max:30', 'unique:credit_notes,code'],
            'invoice_id' => ['required', 'exists:invoices,id'],
            'reason' => ['required', 'string', 'max:500'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'issue_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $invoice = Invoice::findOrFail($request->invoice_id);

        $creditNote = CreditNote::create([
            'code' => $request->code,
            'invoice_id' => $invoice->id,
            'client_id' => $invoice->client_id,
            'reason' => $request->reason,
            'amount' => $request->amount,
            'status' => 'draft',
            'issue_date' => $request->issue_date,
            'notes' => $request->notes,
            'created_by' => auth()->id(),
        ]);

        return response()->json(['message' => 'Credit note created.', 'data' => $creditNote], 201);
    }

    public function update(Request $request, $id): JsonResponse
    {
        $creditNote = CreditNote::findOrFail($id);

        $request->validate([
            'reason' => ['required', 'string', 'max:500'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'issue_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $creditNote->update($request->only(['reason', 'amount', 'issue_date', 'notes']));

        return response()->json(['message' => 'Credit note updated.', 'data' => $creditNote]);
    }

    public function issue($id): JsonResponse
    {
        $creditNote = CreditNote::findOrFail($id);

        if ($creditNote->status !== 'draft') {
            return response()->json(['message' => 'Only draft credit notes can be issued.'], 422);
        }

        $creditNote->update([
            'status' => 'issued',
            'issue_date' => $creditNote->issue_date ?? now()->toDateString(),
        ]);

        return response()->json(['message' => 'Credit note issued.', 'data' => $creditNote]);
    }

    public function void($id): JsonResponse
    {
        $creditNote = CreditNote::findOrFail($id);

        if ($creditNote->status === 'voided') {
            return response()->json(['message' => 'Already voided.'], 422);
        }

        $creditNote->update(['status' => 'voided']);

        return response()->json(['message' => 'Credit note voided.', 'data' => $creditNote]);
    }

    public function destroy($id): JsonResponse
    {
        $creditNote = CreditNote::findOrFail($id);

        if ($creditNote->status !== 'draft') {
            return response()->json(['message' => 'Only draft credit notes can be deleted.'], 422);
        }

        $creditNote->delete();

        return response()->json(['message' => 'Credit note deleted.']);
    }
}
