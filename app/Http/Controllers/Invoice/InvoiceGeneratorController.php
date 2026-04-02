<?php

namespace App\Http\Controllers\Invoice;

use App\Contract\Billing\BillingContract;
use App\Contract\Invoice\InvoiceContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\InvoiceGenerateRequest;
use App\Utils\WebResponse;
use Illuminate\Http\Request;

class InvoiceGeneratorController extends Controller
{
    public function __construct(
        protected BillingContract $billingService,
        protected InvoiceContract $invoiceService,
    ) {}

    public function preview(Request $request)
    {
        $request->validate([
            'project_id' => ['required', 'exists:projects,id'],
            'type' => ['required', 'in:time_entries,milestones,retainer'],
            'date_from' => ['required_if:type,time_entries', 'nullable', 'date'],
            'date_to' => ['required_if:type,time_entries', 'nullable', 'date'],
            'group_by' => ['required_if:type,time_entries', 'nullable', 'in:user,task'],
            'milestone_ids' => ['required_if:type,milestones', 'nullable', 'array'],
            'billing_month' => ['required_if:type,retainer', 'nullable', 'date'],
        ]);

        $projectId = (int) $request->input('project_id');
        $type = $request->input('type');

        $preview = match ($type) {
            'time_entries' => $this->billingService->previewFromTimeEntries(
                $projectId,
                $request->input('date_from'),
                $request->input('date_to'),
                $request->input('group_by', 'user'),
            ),
            'milestones' => $this->billingService->previewFromMilestones(
                $projectId,
                $request->input('milestone_ids', []),
            ),
            'retainer' => $this->billingService->previewRetainer(
                $projectId,
                $request->input('billing_month'),
            ),
        };

        // Include unbilled expenses for the project
        $expenses = $this->billingService->getUnbilledExpenses($projectId);

        return response()->json([
            'preview' => $preview,
            'unbilled_expenses' => $expenses,
        ]);
    }

    public function store(InvoiceGenerateRequest $request)
    {
        $validated = $request->validated();
        $projectId = (int) $validated['project_id'];
        $type = $validated['type'];

        // Build preview to get computed items and source IDs
        $preview = match ($type) {
            'time_entries' => $this->billingService->previewFromTimeEntries(
                $projectId,
                $validated['date_from'],
                $validated['date_to'],
                $validated['group_by'] ?? 'user',
            ),
            'milestones' => $this->billingService->previewFromMilestones(
                $projectId,
                $validated['milestone_ids'] ?? [],
            ),
            'retainer' => $this->billingService->previewRetainer(
                $projectId,
                $validated['billing_month'],
            ),
        };

        // Merge user-provided invoice header fields with computed payloads
        $payloads = array_merge($preview['payloads'], [
            'code' => $validated['code'],
            'title' => $validated['title'],
            'issue_date' => $validated['issue_date'] ?? null,
            'due_date' => $validated['due_date'] ?? null,
            'discount_type' => $validated['discount_type'],
            'discount_value' => $validated['discount_value'] ?? 0,
            'tax_rate' => $validated['tax_rate'] ?? 11,
            'bank_name' => $validated['bank_name'] ?? $preview['payloads']['bank_name'],
            'bank_account_name' => $validated['bank_account_name'] ?? $preview['payloads']['bank_account_name'],
            'bank_account_number' => $validated['bank_account_number'] ?? $preview['payloads']['bank_account_number'],
            'notes' => $validated['notes'] ?? null,
            'created_by' => auth()->id(),
        ]);

        // Combine preview items with expense line items
        $items = $preview['items'];
        $expenseIds = $validated['expense_ids'] ?? [];

        if (! empty($expenseIds)) {
            $expenses = $this->billingService->getUnbilledExpenses($projectId)
                ->whereIn('id', $expenseIds);

            foreach ($expenses as $expense) {
                $items[] = [
                    'title' => $expense->title,
                    'description' => $expense->vendor_name ? "Vendor: {$expense->vendor_name}" : null,
                    'quantity' => 1,
                    'unit' => 'project',
                    'unit_price' => (float) $expense->amount,
                ];
            }
        }

        if (empty($items)) {
            return back()->withErrors(['errors' => 'No billable items found to generate invoice.']);
        }

        $timeEntryIds = $preview['time_entry_ids'] ?? [];
        // If user explicitly selected time entry IDs, use those instead
        if (! empty($validated['time_entry_ids'])) {
            $timeEntryIds = $validated['time_entry_ids'];
        }

        $milestoneIds = $preview['milestone_ids'] ?? [];

        $result = $this->invoiceService->createFromBilling(
            $payloads,
            $items,
            $timeEntryIds,
            $milestoneIds,
            $expenseIds,
        );

        return WebResponse::response($result, 'backoffice.invoice.index');
    }
}
