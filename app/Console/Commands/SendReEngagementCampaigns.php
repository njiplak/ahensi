<?php

namespace App\Console\Commands;

use App\Mail\ReEngagementMail;
use App\Models\Client;
use App\Models\Project;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Mail;

class SendReEngagementCampaigns extends Command
{
    protected $signature = 'clients:send-re-engagement';

    protected $description = 'Send re-engagement emails to inactive clients (no project activity in 90+ days)';

    public function handle(): int
    {
        $inactivityThreshold = 90;
        $cooldownDays = 30;
        $today = Carbon::today();

        $clients = Client::where('status', 'active')
            ->whereNotNull('email')
            ->where(function ($q) use ($cooldownDays, $today) {
                $q->whereNull('re_engagement_sent_at')
                    ->orWhere('re_engagement_sent_at', '<', $today->copy()->subDays($cooldownDays));
            })
            ->get();

        $sent = 0;

        foreach ($clients as $client) {
            $lastProjectDate = Project::where('client_id', $client->id)
                ->whereIn('status', ['active', 'completed', 'on_hold'])
                ->max('updated_at');

            if (!$lastProjectDate) {
                $lastProjectDate = $client->created_at;
            }

            $daysSince = Carbon::parse($lastProjectDate)->diffInDays($today);

            if ($daysSince < $inactivityThreshold) {
                continue;
            }

            Mail::to($client->email)->send(new ReEngagementMail($client, $daysSince));

            $client->update([
                're_engagement_sent_at' => now(),
                'engagement_level' => 'at_risk',
            ]);

            $sent++;
            $this->info("Re-engagement sent to {$client->name} ({$client->email}) — {$daysSince} days inactive");
        }

        $this->info("Done. {$sent} re-engagement email(s) sent.");

        return self::SUCCESS;
    }
}
