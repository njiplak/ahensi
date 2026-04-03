<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\Lead;
use App\Models\LeadActivity;
use App\Models\LeadFollowUp;
use App\Models\Proposal;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    private const STAGE_PROBABILITIES = [
        'inquiry' => 0.10,
        'qualified' => 0.25,
        'proposal_sent' => 0.40,
        'negotiating' => 0.60,
    ];

    public function data(): JsonResponse
    {
        $now = now();
        $today = today();
        $goalSetting = Setting::where('key', 'sales_revenue_goal')->first();
        $revenueGoal = $goalSetting ? json_decode($goalSetting->value, true) : null;
        $goalCurrency = $revenueGoal['currency'] ?? 'IDR';

        return response()->json([
            'follow_ups' => $this->followUps($today),
            'stale_leads' => $this->staleLeads(),
            'pipeline' => $this->pipeline(),
            'revenue' => $this->revenue($revenueGoal, $now),
            'recent_activity' => $this->recentWinsLosses(),
            'pending_proposals' => $this->pendingProposals(),
            're_engagement' => $this->reEngagement($now),
            'win_rate' => $this->winRate($now),
            'action_queue' => $this->actionQueue($today, $goalCurrency),
            'weighted_pipeline' => $this->weightedPipeline(),
            'activity_scorecard' => $this->activityScorecard($now),
            'proposal_pipeline' => $this->proposalPipeline($now),
            'collection' => $this->collectionTracker($today),
            'pipeline_health' => $this->pipelineHealth(),
        ]);
    }

    public function setGoal(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'monthly' => ['required', 'numeric', 'min:0'],
            'quarterly' => ['required', 'numeric', 'min:0'],
            'currency' => ['required', 'string', 'size:3'],
        ]);

        Setting::updateOrCreate(
            ['key' => 'sales_revenue_goal'],
            ['value' => json_encode($validated)]
        );

        return response()->json(['message' => 'Revenue goal saved.']);
    }

    // ─── Follow-ups ─────────────────────────────────────────────

    private function followUps(CarbonInterface $today): array
    {
        $base = LeadFollowUp::with('lead:id,company_name,status', 'assignee:id,name')
            ->whereNull('completed_at');

        $overdue = (clone $base)
            ->where('due_date', '<', $today->toDateString())
            ->orderBy('due_date')
            ->get();

        $todayItems = (clone $base)
            ->where('due_date', $today->toDateString())
            ->orderBy('due_date')
            ->get();

        $upcoming = (clone $base)
            ->where('due_date', '>', $today->toDateString())
            ->where('due_date', '<=', $today->copy()->addDays(7)->toDateString())
            ->orderBy('due_date')
            ->limit(10)
            ->get();

        return [
            'today' => $todayItems,
            'overdue' => $overdue,
            'upcoming' => $upcoming,
        ];
    }

    // ─── Stale leads ────────────────────────────────────────────

    private function staleLeads(): array
    {
        return Lead::with('assignee:id,name')
            ->whereNotIn('status', ['won', 'lost'])
            ->get()
            ->filter(fn ($lead) => $lead->staleLevel() === 'stale')
            ->map(fn ($lead) => [
                'id' => $lead->id,
                'company_name' => $lead->company_name,
                'status' => $lead->status,
                'stale_days' => $lead->staleDays(),
                'assignee' => $lead->assignee ? ['id' => $lead->assignee->id, 'name' => $lead->assignee->name] : null,
                'estimated_value' => $lead->estimated_value,
                'currency' => $lead->currency,
            ])
            ->sortByDesc('stale_days')
            ->values()
            ->all();
    }

    // ─── Pipeline summary ───────────────────────────────────────

    private function pipeline(): array
    {
        $stages = Lead::selectRaw("status, COUNT(*) as cnt, COALESCE(SUM(estimated_value), 0) as total_value")
            ->whereNotIn('status', ['won', 'lost'])
            ->groupBy('status')
            ->get()
            ->map(fn ($row) => [
                'status' => $row->status,
                'label' => ucwords(str_replace('_', ' ', $row->status)),
                'count' => $row->cnt,
                'total_value' => (float) $row->total_value,
            ])
            ->values();

        return [
            'stages' => $stages,
            'total_value' => $stages->sum('total_value'),
            'total_leads' => $stages->sum('count'),
        ];
    }

    // ─── Revenue ────────────────────────────────────────────────

    private function revenue(?array $revenueGoal, CarbonInterface $now): array
    {
        return [
            'goal' => $revenueGoal,
            'current_month_won' => (float) Lead::where('status', 'won')
                ->whereMonth('updated_at', $now->month)
                ->whereYear('updated_at', $now->year)
                ->sum('estimated_value'),
            'current_quarter_won' => (float) Lead::where('status', 'won')
                ->where('updated_at', '>=', $now->copy()->startOfQuarter())
                ->sum('estimated_value'),
        ];
    }

    // ─── Recent wins/losses ─────────────────────────────────────

    private function recentWinsLosses(): array
    {
        return LeadActivity::with('lead:id,company_name,estimated_value,currency,won_reason,lost_reason', 'user:id,name')
            ->where('type', 'status_change')
            ->whereRaw("JSON_EXTRACT(metadata, '$.to') IN ('won', 'lost')")
            ->orderByDesc('created_at')
            ->limit(5)
            ->get()
            ->map(fn ($a) => [
                'id' => $a->id,
                'lead' => $a->lead,
                'user' => $a->user,
                'outcome' => json_decode(json_encode($a->metadata), true)['to'] ?? null,
                'created_at' => $a->created_at->toISOString(),
            ])
            ->all();
    }

    // ─── Pending proposals ──────────────────────────────────────

    private function pendingProposals(): array
    {
        return Proposal::with('lead:id,company_name', 'client:id,name')
            ->whereIn('status', ['sent', 'viewed'])
            ->orderByDesc('sent_at')
            ->limit(5)
            ->get()
            ->map(fn ($p) => [
                'id' => $p->id,
                'title' => $p->title,
                'status' => $p->status,
                'total' => $p->total,
                'currency' => $p->currency,
                'sent_at' => $p->sent_at?->toISOString(),
                'viewed_at' => $p->viewed_at?->toISOString(),
                'client' => $p->client,
                'lead' => $p->lead,
            ])
            ->all();
    }

    // ─── Re-engagement candidates ───────────────────────────────

    private function reEngagement(CarbonInterface $now): array
    {
        return Lead::where('status', 'lost')
            ->where('updated_at', '<=', $now->copy()->subDays(90))
            ->whereNotNull('estimated_value')
            ->orderByDesc('estimated_value')
            ->limit(5)
            ->get()
            ->map(fn ($l) => [
                'id' => $l->id,
                'company_name' => $l->company_name,
                'estimated_value' => $l->estimated_value,
                'currency' => $l->currency,
                'lost_reason' => $l->lost_reason,
                'days_since_lost' => $l->updated_at->diffInDays(now()),
            ])
            ->all();
    }

    // ─── Win rate trend ─────────────────────────────────────────

    private function winRate(CarbonInterface $now): array
    {
        $recentWon = Lead::where('status', 'won')->where('updated_at', '>=', $now->copy()->subMonths(3))->count();
        $recentLost = Lead::where('status', 'lost')->where('updated_at', '>=', $now->copy()->subMonths(3))->count();
        $recentWinRate = ($recentWon + $recentLost) > 0 ? round($recentWon / ($recentWon + $recentLost) * 100, 1) : 0;

        $priorWon = Lead::where('status', 'won')->whereBetween('updated_at', [$now->copy()->subMonths(6), $now->copy()->subMonths(3)])->count();
        $priorLost = Lead::where('status', 'lost')->whereBetween('updated_at', [$now->copy()->subMonths(6), $now->copy()->subMonths(3)])->count();
        $priorWinRate = ($priorWon + $priorLost) > 0 ? round($priorWon / ($priorWon + $priorLost) * 100, 1) : 0;

        return [
            'recent' => $recentWinRate,
            'prior' => $priorWinRate,
            'trend' => $recentWinRate - $priorWinRate,
        ];
    }

    // ─── Priority Action Queue ──────────────────────────────────

    private function actionQueue(CarbonInterface $today, string $currency): array
    {
        $actions = collect();

        // 1. Unresponded inquiries — leads with zero activities
        $unresponded = Lead::whereNotIn('status', ['won', 'lost'])
            ->whereDoesntHave('activities')
            ->orderBy('created_at')
            ->limit(10)
            ->get();

        foreach ($unresponded as $lead) {
            $hours = $lead->created_at->diffInHours(now());
            $actions->push([
                'type' => 'unresponded_inquiry',
                'priority' => 1,
                'id' => $lead->id,
                'label' => $lead->company_name,
                'sub' => $hours < 24
                    ? "New inquiry — no response in {$hours}h"
                    : 'New inquiry — no response in ' . round($hours / 24) . 'd',
                'value' => (float) $lead->estimated_value,
                'currency' => $lead->currency ?? $currency,
                'route_type' => 'lead',
                'route_id' => $lead->id,
            ]);
        }

        // 2. Hot proposals — viewed by client but no decision yet
        $hotProposals = Proposal::with('client:id,name', 'lead:id,company_name')
            ->where('status', 'viewed')
            ->orderBy('viewed_at')
            ->limit(10)
            ->get();

        foreach ($hotProposals as $p) {
            $name = $p->client?->name ?? $p->lead?->company_name ?? 'Unknown';
            $actions->push([
                'type' => 'hot_proposal',
                'priority' => 2,
                'id' => $p->id,
                'label' => $p->title,
                'sub' => "{$name} viewed " . $p->viewed_at->diffForHumans(),
                'value' => (float) $p->total,
                'currency' => $p->currency ?? $currency,
                'route_type' => 'proposal',
                'route_id' => $p->id,
            ]);
        }

        // 3. Overdue follow-ups
        $overdueFollowUps = LeadFollowUp::with('lead:id,company_name')
            ->whereNull('completed_at')
            ->where('due_date', '<', $today->toDateString())
            ->orderBy('due_date')
            ->limit(10)
            ->get();

        foreach ($overdueFollowUps as $fu) {
            if (! $fu->lead) {
                continue;
            }
            $days = Carbon::parse($fu->due_date)->diffInDays($today);
            $actions->push([
                'type' => 'overdue_follow_up',
                'priority' => 3,
                'id' => $fu->id,
                'label' => $fu->lead->company_name,
                'sub' => ($fu->note ? "{$fu->note} — " : '') . "{$days}d overdue",
                'value' => null,
                'currency' => $currency,
                'route_type' => 'lead',
                'route_id' => $fu->lead->id,
            ]);
        }

        // 4. Today's follow-ups
        $todayFollowUps = LeadFollowUp::with('lead:id,company_name')
            ->whereNull('completed_at')
            ->where('due_date', $today->toDateString())
            ->orderBy('due_date')
            ->limit(10)
            ->get();

        foreach ($todayFollowUps as $fu) {
            if (! $fu->lead) {
                continue;
            }
            $actions->push([
                'type' => 'today_follow_up',
                'priority' => 4,
                'id' => $fu->id,
                'label' => $fu->lead->company_name,
                'sub' => $fu->note ? "{$fu->note} — due today" : 'Due today',
                'value' => null,
                'currency' => $currency,
                'route_type' => 'lead',
                'route_id' => $fu->lead->id,
            ]);
        }

        // 5. Expiring proposals — valid_until within 7 days
        $expiringProposals = Proposal::with('client:id,name', 'lead:id,company_name')
            ->whereIn('status', ['sent', 'viewed'])
            ->whereNotNull('valid_until')
            ->where('valid_until', '>=', $today->toDateString())
            ->where('valid_until', '<=', $today->copy()->addDays(7)->toDateString())
            ->orderBy('valid_until')
            ->limit(10)
            ->get();

        foreach ($expiringProposals as $p) {
            $days = Carbon::parse($p->valid_until)->diffInDays($today);
            $name = $p->client?->name ?? $p->lead?->company_name ?? 'Unknown';
            $actions->push([
                'type' => 'expiring_proposal',
                'priority' => 5,
                'id' => $p->id,
                'label' => $p->title,
                'sub' => "{$name} — expires in {$days}d",
                'value' => (float) $p->total,
                'currency' => $p->currency ?? $currency,
                'route_type' => 'proposal',
                'route_id' => $p->id,
            ]);
        }

        // 6. Overdue invoices
        $overdueInvoices = Invoice::with('client:id,name', 'items')
            ->whereNotIn('status', ['paid', 'cancelled', 'draft'])
            ->whereNotNull('due_date')
            ->where('due_date', '<', $today->toDateString())
            ->orderBy('due_date')
            ->limit(10)
            ->get();

        foreach ($overdueInvoices as $inv) {
            $days = Carbon::parse($inv->due_date)->diffInDays($today);
            $actions->push([
                'type' => 'overdue_invoice',
                'priority' => 6,
                'id' => $inv->id,
                'label' => $inv->title ?? $inv->code,
                'sub' => ($inv->client?->name ?? 'Unknown') . " — {$days}d overdue",
                'value' => (float) $inv->total,
                'currency' => $currency,
                'route_type' => 'invoice',
                'route_id' => $inv->id,
            ]);
        }

        return $actions->sortBy('priority')->values()->all();
    }

    // ─── Weighted Pipeline ──────────────────────────────────────

    private function weightedPipeline(): array
    {
        $leads = Lead::whereNotIn('status', ['won', 'lost'])
            ->whereNotNull('estimated_value')
            ->get(['status', 'estimated_value']);

        $byStage = [];
        $totalWeighted = 0;

        foreach (self::STAGE_PROBABILITIES as $stage => $prob) {
            $stageLeads = $leads->where('status', $stage);
            $raw = (float) $stageLeads->sum('estimated_value');
            $weighted = $raw * $prob;
            $totalWeighted += $weighted;
            $byStage[] = [
                'status' => $stage,
                'label' => ucwords(str_replace('_', ' ', $stage)),
                'probability' => (int) ($prob * 100),
                'raw_value' => $raw,
                'weighted_value' => round($weighted, 2),
                'count' => $stageLeads->count(),
            ];
        }

        return [
            'stages' => $byStage,
            'total_weighted' => round($totalWeighted, 2),
        ];
    }

    // ─── Activity Scorecard ─────────────────────────────────────

    private function activityScorecard(CarbonInterface $now): array
    {
        $weekStart = $now->copy()->startOfWeek();
        $weekEnd = $now->copy()->endOfWeek();

        // Activities this week grouped by type
        $thisWeek = LeadActivity::whereBetween('created_at', [$weekStart, $weekEnd])
            ->whereIn('type', ['call', 'email', 'meeting', 'note'])
            ->selectRaw("type, COUNT(*) as cnt")
            ->groupBy('type')
            ->pluck('cnt', 'type')
            ->all();

        $totalThisWeek = array_sum($thisWeek);
        $dayOfWeek = max(1, $now->dayOfWeekIso);

        // Avg inquiry response time: hours from lead.created_at to first activity
        $respondedLeads = Lead::whereHas('activities')
            ->where('created_at', '>=', $now->copy()->subDays(90))
            ->with(['activities' => fn ($q) => $q->orderBy('created_at')->limit(1)])
            ->get();

        $responseTimes = $respondedLeads
            ->map(function ($lead) {
                $first = $lead->activities->first();
                if (! $first) {
                    return null;
                }

                return $lead->created_at->diffInHours($first->created_at);
            })
            ->filter()
            ->values();

        $avgResponseHours = $responseTimes->count() > 0
            ? round($responseTimes->avg(), 1)
            : null;

        // Last week total for comparison
        $lastWeekStart = $weekStart->copy()->subWeek();
        $lastWeekEnd = $weekStart->copy()->subSecond();
        $lastWeekTotal = LeadActivity::whereBetween('created_at', [$lastWeekStart, $lastWeekEnd])
            ->whereIn('type', ['call', 'email', 'meeting', 'note'])
            ->count();

        return [
            'this_week' => $thisWeek,
            'total_this_week' => $totalThisWeek,
            'avg_per_day' => round($totalThisWeek / $dayOfWeek, 1),
            'last_week_total' => $lastWeekTotal,
            'avg_response_hours' => $avgResponseHours,
        ];
    }

    // ─── Proposal Pipeline ──────────────────────────────────────

    private function proposalPipeline(CarbonInterface $now): array
    {
        // Drafts
        $drafts = Proposal::where('status', 'draft')->with('items')->get();
        $draftTotal = $drafts->sum(fn ($p) => $p->total);

        // Sent — with days waiting
        $sent = Proposal::with('client:id,name', 'lead:id,company_name', 'items')
            ->where('status', 'sent')
            ->orderBy('sent_at')
            ->get()
            ->map(fn ($p) => [
                'id' => $p->id,
                'title' => $p->title,
                'client_name' => $p->client?->name ?? $p->lead?->company_name ?? 'Unknown',
                'total' => (float) $p->total,
                'currency' => $p->currency,
                'days_waiting' => $p->sent_at ? $p->sent_at->diffInDays($now) : 0,
            ]);

        // Viewed (hot)
        $viewed = Proposal::with('client:id,name', 'lead:id,company_name', 'items')
            ->where('status', 'viewed')
            ->orderByDesc('viewed_at')
            ->get()
            ->map(fn ($p) => [
                'id' => $p->id,
                'title' => $p->title,
                'client_name' => $p->client?->name ?? $p->lead?->company_name ?? 'Unknown',
                'total' => (float) $p->total,
                'currency' => $p->currency,
                'viewed_at' => $p->viewed_at?->toISOString(),
            ]);

        // Acceptance rate (last 90 days)
        $recentDecided = Proposal::whereIn('status', ['accepted', 'rejected'])
            ->where('updated_at', '>=', $now->copy()->subDays(90))
            ->count();
        $recentAccepted = Proposal::where('status', 'accepted')
            ->where('accepted_at', '>=', $now->copy()->subDays(90))
            ->count();
        $acceptanceRate = $recentDecided > 0
            ? round($recentAccepted / $recentDecided * 100, 1)
            : null;

        // Average days to accept
        $acceptedProposals = Proposal::where('status', 'accepted')
            ->whereNotNull('sent_at')
            ->whereNotNull('accepted_at')
            ->where('accepted_at', '>=', $now->copy()->subDays(180))
            ->get(['sent_at', 'accepted_at']);

        $avgDaysToAccept = $acceptedProposals->count() > 0
            ? round($acceptedProposals->avg(fn ($p) => $p->sent_at->diffInDays($p->accepted_at)), 1)
            : null;

        return [
            'drafts_count' => $drafts->count(),
            'drafts_value' => round($draftTotal, 2),
            'sent' => $sent->all(),
            'viewed' => $viewed->all(),
            'acceptance_rate' => $acceptanceRate,
            'avg_days_to_accept' => $avgDaysToAccept,
        ];
    }

    // ─── Collection Tracker ─────────────────────────────────────

    private function collectionTracker(CarbonInterface $today): array
    {
        $outstanding = Invoice::with('client:id,name', 'items')
            ->whereNotIn('status', ['paid', 'cancelled', 'draft'])
            ->get();

        $current = ['count' => 0, 'total' => 0];
        $bucket1_30 = ['count' => 0, 'total' => 0];
        $bucket31_60 = ['count' => 0, 'total' => 0];
        $bucket60plus = ['count' => 0, 'total' => 0];

        foreach ($outstanding as $inv) {
            $total = (float) $inv->total;

            if (! $inv->due_date || ! $inv->due_date->isPast()) {
                $current['count']++;
                $current['total'] += $total;
            } else {
                $daysOverdue = $inv->due_date->diffInDays($today);
                if ($daysOverdue <= 30) {
                    $bucket1_30['count']++;
                    $bucket1_30['total'] += $total;
                } elseif ($daysOverdue <= 60) {
                    $bucket31_60['count']++;
                    $bucket31_60['total'] += $total;
                } else {
                    $bucket60plus['count']++;
                    $bucket60plus['total'] += $total;
                }
            }
        }

        $totalOutstanding = $current['total'] + $bucket1_30['total'] + $bucket31_60['total'] + $bucket60plus['total'];

        // Due this week
        $dueThisWeek = Invoice::with('client:id,name', 'items')
            ->whereNotIn('status', ['paid', 'cancelled'])
            ->whereNotNull('due_date')
            ->where('due_date', '>=', $today->toDateString())
            ->where('due_date', '<=', $today->copy()->addDays(7)->toDateString())
            ->orderBy('due_date')
            ->limit(10)
            ->get()
            ->map(fn ($inv) => [
                'id' => $inv->id,
                'code' => $inv->code,
                'title' => $inv->title,
                'client_name' => $inv->client?->name ?? 'Unknown',
                'total' => (float) $inv->total,
                'due_date' => $inv->due_date->toDateString(),
            ]);

        // On-time payment rate (last 90 days)
        $recentPaid = Invoice::where('status', 'paid')
            ->whereNotNull('paid_at')
            ->whereNotNull('due_date')
            ->where('paid_at', '>=', $today->copy()->subDays(90))
            ->get(['paid_at', 'due_date']);

        $onTime = $recentPaid->filter(fn ($inv) => $inv->paid_at->lte($inv->due_date))->count();
        $onTimeRate = $recentPaid->count() > 0
            ? round($onTime / $recentPaid->count() * 100, 1)
            : null;

        return [
            'current' => $current,
            'overdue_1_30' => $bucket1_30,
            'overdue_31_60' => $bucket31_60,
            'overdue_60_plus' => $bucket60plus,
            'total_outstanding' => round($totalOutstanding, 2),
            'due_this_week' => $dueThisWeek->all(),
            'on_time_rate' => $onTimeRate,
        ];
    }

    // ─── Pipeline Health ────────────────────────────────────────

    private function pipelineHealth(): array
    {
        $activeLeads = Lead::whereNotIn('status', ['won', 'lost'])->get();

        $stageHealth = [];
        foreach (Lead::STALE_THRESHOLDS as $stage => $threshold) {
            $leadsInStage = $activeLeads->where('status', $stage);
            $count = $leadsInStage->count();
            if ($count === 0) {
                $stageHealth[] = [
                    'status' => $stage,
                    'label' => ucwords(str_replace('_', ' ', $stage)),
                    'count' => 0,
                    'avg_days' => 0,
                    'threshold' => $threshold,
                    'bottlenecked' => 0,
                ];

                continue;
            }

            $days = $leadsInStage->map(fn ($l) => $l->staleDays() ?? 0);
            $avgDays = round($days->avg(), 1);
            $bottlenecked = $days->filter(fn ($d) => $d >= $threshold)->count();

            $stageHealth[] = [
                'status' => $stage,
                'label' => ucwords(str_replace('_', ' ', $stage)),
                'count' => $count,
                'avg_days' => $avgDays,
                'threshold' => $threshold,
                'bottlenecked' => $bottlenecked,
            ];
        }

        return $stageHealth;
    }
}
