<?php

namespace App\Service\Invoice;

use App\Contract\Billing\BillingContract;
use App\Contract\Invoice\InvoiceContract;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\Milestone;
use App\Models\TimeEntry;
use App\Service\BaseService;
use Exception;
use Illuminate\Support\Facades\DB;

class InvoiceService extends BaseService implements InvoiceContract
{
    protected array $relation = ['client', 'project', 'proposal', 'items', 'creator'];

    public function __construct(Invoice $model)
    {
        parent::__construct($model);
    }

    public function createWithItems(array $payloads, array $items): mixed
    {
        try {
            DB::beginTransaction();

            $invoice = $this->model->create($payloads);

            foreach ($items as $index => $item) {
                $item['sort_order'] = $item['sort_order'] ?? $index;
                $invoice->items()->create($item);
            }

            DB::commit();

            return $invoice->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function updateWithItems(int $id, array $payloads, array $items): mixed
    {
        try {
            DB::beginTransaction();

            $invoice = $this->model->findOrFail($id);
            $invoice->update($payloads);

            $invoice->items()->delete();

            foreach ($items as $index => $item) {
                $item['sort_order'] = $item['sort_order'] ?? $index;
                $invoice->items()->create($item);
            }

            DB::commit();

            return $invoice->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function findByToken(string $token): mixed
    {
        try {
            return $this->model
                ->with($this->relation)
                ->where('token', $token)
                ->firstOrFail();
        } catch (Exception $e) {
            return $e;
        }
    }

    public function markAsSent(int $id): mixed
    {
        try {
            DB::beginTransaction();

            $invoice = $this->model->findOrFail($id);
            $invoice->update([
                'status' => 'sent',
                'sent_at' => now(),
                'issue_date' => $invoice->issue_date ?? now()->toDateString(),
            ]);

            DB::commit();

            return $invoice->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function markAsViewed(string $token): mixed
    {
        try {
            $invoice = $this->model->where('token', $token)->firstOrFail();

            if (is_null($invoice->viewed_at) && $invoice->status === 'sent') {
                $invoice->update([
                    'status' => 'viewed',
                    'viewed_at' => now(),
                ]);
            }

            return $invoice;
        } catch (Exception $e) {
            return $e;
        }
    }

    public function markAsPaid(int $id, array $paymentData): mixed
    {
        try {
            DB::beginTransaction();

            $invoice = $this->model->findOrFail($id);
            $invoice->update(array_merge($paymentData, [
                'status' => 'paid',
                'paid_at' => now(),
            ]));

            DB::commit();

            return $invoice->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function cancel(int $id): mixed
    {
        try {
            DB::beginTransaction();

            $invoice = $this->model->findOrFail($id);
            $invoice->update(['status' => 'cancelled']);

            DB::commit();

            return $invoice->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function createFromBilling(
        array $payloads,
        array $items,
        array $timeEntryIds = [],
        array $milestoneIds = [],
        array $expenseIds = [],
    ): mixed {
        try {
            DB::beginTransaction();

            $invoice = $this->model->create($payloads);

            foreach ($items as $index => $item) {
                $item['sort_order'] = $item['sort_order'] ?? $index;
                $invoice->items()->create($item);
            }

            // Stamp invoice_id on source records and snapshot billable rates
            if (! empty($timeEntryIds)) {
                $billingService = app(BillingContract::class);
                $timeEntries = TimeEntry::whereIn('id', $timeEntryIds)->get();

                foreach ($timeEntries as $entry) {
                    $entry->update([
                        'invoice_id' => $invoice->id,
                        'billable_rate' => $billingService->resolveRate($entry),
                    ]);
                }
            }

            if (! empty($milestoneIds)) {
                Milestone::whereIn('id', $milestoneIds)->update(['invoice_id' => $invoice->id]);
            }

            if (! empty($expenseIds)) {
                Expense::whereIn('id', $expenseIds)->update(['invoice_id' => $invoice->id]);
            }

            DB::commit();

            return $invoice->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }
}
