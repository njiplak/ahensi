<?php

namespace App\Console\Commands;

use App\Models\Invoice;
use App\Models\RecurringInvoiceSchedule;
use App\Models\Setting;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class GenerateRecurringInvoices extends Command
{
    protected $signature = 'invoices:generate-recurring';

    protected $description = 'Generate invoices from active recurring schedules that are due';

    public function handle(): int
    {
        $today = Carbon::today();

        $schedules = RecurringInvoiceSchedule::where('is_active', true)
            ->where('next_run_at', '<=', $today->toDateString())
            ->with(['project:id,name,code', 'client:id,name'])
            ->get();

        if ($schedules->isEmpty()) {
            $this->info('No recurring invoices due today.');
            return self::SUCCESS;
        }

        $generated = 0;

        foreach ($schedules as $schedule) {
            try {
                DB::beginTransaction();

                $code = 'INV-' . strtoupper(substr(uniqid(), -6));
                $dueDate = $today->copy()->addDays(30);

                $bankName = Setting::where('key', 'bank_name')->value('value');
                $bankAccountName = Setting::where('key', 'bank_account_name')->value('value');
                $bankAccountNumber = Setting::where('key', 'bank_account_number')->value('value');

                $invoice = Invoice::create([
                    'code' => $code,
                    'client_id' => $schedule->client_id,
                    'project_id' => $schedule->project_id,
                    'title' => $schedule->title . ' — ' . $today->format('F Y'),
                    'summary' => $schedule->description,
                    'status' => 'draft',
                    'issue_date' => $today->toDateString(),
                    'due_date' => $dueDate->toDateString(),
                    'discount_type' => 'none',
                    'discount_value' => 0,
                    'tax_rate' => $schedule->tax_rate,
                    'bank_name' => $bankName,
                    'bank_account_name' => $bankAccountName,
                    'bank_account_number' => $bankAccountNumber,
                    'created_by' => $schedule->created_by,
                ]);

                $invoice->items()->create([
                    'title' => $schedule->title,
                    'description' => $schedule->description,
                    'quantity' => 1,
                    'unit' => 'month',
                    'unit_price' => $schedule->amount,
                    'sort_order' => 0,
                ]);

                // Advance the schedule
                $nextRun = match ($schedule->frequency) {
                    'weekly' => $today->copy()->addWeek(),
                    'quarterly' => $today->copy()->addQuarter(),
                    'yearly' => $today->copy()->addYear(),
                    default => $today->copy()->addMonth(),
                };

                $schedule->update([
                    'last_generated_at' => $today->toDateString(),
                    'next_run_at' => $nextRun->toDateString(),
                    'generated_count' => $schedule->generated_count + 1,
                ]);

                DB::commit();
                $generated++;

                $this->info("Generated {$code} for {$schedule->client->name} ({$schedule->project->name})");
            } catch (\Exception $e) {
                DB::rollBack();
                $this->error("Failed for schedule #{$schedule->id}: {$e->getMessage()}");
            }
        }

        $this->info("Done. {$generated} invoice(s) generated.");

        return self::SUCCESS;
    }
}
