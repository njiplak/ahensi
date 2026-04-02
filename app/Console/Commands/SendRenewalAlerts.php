<?php

namespace App\Console\Commands;

use App\Mail\RenewalAlertMail;
use App\Models\Project;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

class SendRenewalAlerts extends Command
{
    protected $signature = 'alerts:contract-renewal';

    protected $description = 'Send renewal alerts for projects approaching their due date';

    public function handle(): int
    {
        $today = Carbon::today();
        $checkDates = [30, 14, 7];

        $sent = 0;

        foreach ($checkDates as $days) {
            $targetDate = $today->copy()->addDays($days)->toDateString();

            $projects = Project::whereIn('status', ['active', 'on_hold'])
                ->where('due_date', $targetDate)
                ->where(function ($q) use ($today) {
                    $q->whereNull('renewal_alerted_at')
                        ->orWhere('renewal_alerted_at', '<', $today->subDays(6));
                })
                ->with('client:id,name,email')
                ->get();

            foreach ($projects as $project) {
                // Send to project creator or first admin
                $recipient = $project->creator ?? User::whereHas('roles', function ($q) {
                    $q->whereIn('name', ['super_admin', 'admin']);
                })->first();

                if (!$recipient?->email) {
                    $this->warn("Skipping {$project->code}: no recipient found.");
                    continue;
                }

                Mail::to($recipient->email)->send(new RenewalAlertMail($project, $days));

                $project->update(['renewal_alerted_at' => now()]);
                $sent++;

                $this->info("Renewal alert sent for {$project->code} ({$days} days) to {$recipient->email}");
            }
        }

        $this->info("Done. {$sent} alert(s) sent.");

        return self::SUCCESS;
    }
}
