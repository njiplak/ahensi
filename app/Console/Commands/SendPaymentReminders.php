<?php

namespace App\Console\Commands;

use App\Mail\PaymentReminderMail;
use App\Models\Invoice;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

class SendPaymentReminders extends Command
{
    protected $signature = 'invoices:send-reminders';

    protected $description = 'Send payment reminder emails for overdue invoices';

    public function handle(): int
    {
        $today = Carbon::today()->toDateString();
        $sevenDaysAgo = Carbon::today()->subDays(7);

        $invoices = Invoice::whereIn('status', ['sent', 'viewed'])
            ->where('due_date', '<', $today)
            ->where(function ($q) use ($sevenDaysAgo) {
                $q->whereNull('reminder_sent_at')
                    ->orWhere('reminder_sent_at', '<', $sevenDaysAgo);
            })
            ->with('client:id,name,email')
            ->get();

        $sent = 0;

        foreach ($invoices as $invoice) {
            $email = $invoice->client?->email;

            if (!$email) {
                $this->warn("Skipping invoice {$invoice->code}: client has no email.");
                continue;
            }

            Mail::to($email)->send(new PaymentReminderMail($invoice));

            $invoice->update(['reminder_sent_at' => now()]);
            $sent++;

            $this->info("Reminder sent for {$invoice->code} to {$email}");
        }

        $this->info("Done. {$sent} reminder(s) sent.");

        return self::SUCCESS;
    }
}
