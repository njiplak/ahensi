<?php

namespace App\Http\Controllers\Analytics;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Lead;
use App\Models\LeadActivity;
use App\Models\Milestone;
use App\Models\Project;
use App\Models\Proposal;
use App\Models\Setting;
use Carbon\CarbonInterface;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;

class SalesAnalyticsController extends Controller
{
    private const STAGE_WEIGHTS = [
        'inquiry' => 0.10,
        'qualified' => 0.25,
        'proposal_sent' => 0.40,
        'negotiating' => 0.60,
    ];

    private const STAGE_ORDER = [
        'inquiry' => 0,
        'qualified' => 1,
        'proposal_sent' => 2,
        'negotiating' => 3,
        'won' => 4,
        'lost' => 5,
    ];

    public function index()
    {
        return Inertia::render('analytics/sales');
    }

    public function data(): JsonResponse
    {
        $now = now();

        return response()->json([
            'kpis' => $this->kpis($now),
            'forecast' => $this->forecast(),
            'funnel' => $this->funnel(),
            'monthly_trend' => $this->monthlyTrend($now),
            'velocity' => $this->velocity(),
            'source_roi' => $this->sourceRoi(),
            'win_reasons' => $this->reasonBreakdown('won', 'won_reason'),
            'loss_reasons' => $this->reasonBreakdown('lost', 'lost_reason'),
            'recent_lost' => $this->recentLost(),
        ]);
    }

    // ─── KPI Cards ──────────────────────────────────────────────

    private function kpis(CarbonInterface $now): array
    {
        $totalWon = Lead::where('status', 'won')->count();
        $totalLost = Lead::where('status', 'lost')->count();
        $totalClosed = $totalWon + $totalLost;
        $winRate = $totalClosed > 0 ? round($totalWon / $totalClosed * 100, 1) : 0;

        $avgDealSize = (float) (Lead::where('status', 'won')->avg('estimated_value') ?? 0);
        $totalWonValue = (float) Lead::where('status', 'won')->sum('estimated_value');

        // Avg sales cycle
        $avgCycle = $this->avgDealCycle();

        // Pipeline coverage ratio
        $goalSetting = Setting::where('key', 'sales_revenue_goal')->first();
        $monthlyGoal = 0;
        $goalCurrency = 'IDR';
        if ($goalSetting) {
            $goal = json_decode($goalSetting->value, true);
            $monthlyGoal = $goal['monthly'] ?? 0;
            $goalCurrency = $goal['currency'] ?? 'IDR';
        }

        $pipelineValue = (float) Lead::whereNotIn('status', ['won', 'lost'])->sum('estimated_value');
        $coverageRatio = $monthlyGoal > 0 ? round($pipelineValue / $monthlyGoal, 1) : null;

        // Proposal acceptance rate (90d)
        $proposalDecided = Proposal::whereIn('status', ['accepted', 'rejected'])
            ->where('updated_at', '>=', $now->copy()->subDays(90))
            ->count();
        $proposalAccepted = Proposal::where('status', 'accepted')
            ->where('accepted_at', '>=', $now->copy()->subDays(90))
            ->count();
        $proposalRate = $proposalDecided > 0 ? round($proposalAccepted / $proposalDecided * 100, 1) : null;

        // This quarter won
        $quarterWon = (float) Lead::where('status', 'won')
            ->where('updated_at', '>=', $now->copy()->startOfQuarter())
            ->sum('estimated_value');

        // Activity this week
        $weekStart = $now->copy()->startOfWeek();
        $activitiesThisWeek = LeadActivity::where('created_at', '>=', $weekStart)
            ->whereIn('type', ['call', 'email', 'meeting', 'note'])
            ->count();

        // Avg response time
        $respondedLeads = Lead::whereHas('activities')
            ->where('created_at', '>=', $now->copy()->subDays(90))
            ->with(['activities' => fn ($q) => $q->orderBy('created_at')->limit(1)])
            ->get();

        $responseTimes = $respondedLeads->map(function ($lead) {
            $first = $lead->activities->first();
            return $first ? $lead->created_at->diffInHours($first->created_at) : null;
        })->filter()->values();

        $avgResponseHours = $responseTimes->count() > 0 ? round($responseTimes->avg(), 1) : null;

        return [
            'win_rate' => $winRate,
            'avg_deal_size' => round($avgDealSize),
            'total_won_value' => round($totalWonValue),
            'avg_cycle_days' => $avgCycle,
            'pipeline_value' => round($pipelineValue),
            'coverage_ratio' => $coverageRatio,
            'proposal_acceptance_rate' => $proposalRate,
            'quarter_won' => round($quarterWon),
            'monthly_goal' => $monthlyGoal,
            'currency' => $goalCurrency,
            'activities_this_week' => $activitiesThisWeek,
            'avg_response_hours' => $avgResponseHours,
            'total_won' => $totalWon,
            'total_lost' => $totalLost,
        ];
    }

    // ─── Revenue Forecast ───────────────────────────────────────

    private function forecast(): array
    {
        $pipelineLeads = Lead::whereNotIn('status', ['won', 'lost'])
            ->selectRaw("status, COUNT(*) as cnt, COALESCE(SUM(estimated_value), 0) as total_value")
            ->groupBy('status')
            ->get();

        $weightedPipeline = $pipelineLeads->sum(function ($row) {
            $weight = self::STAGE_WEIGHTS[$row->status] ?? 0.1;
            return (float) $row->total_value * $weight;
        });

        $rawPipeline = (float) $pipelineLeads->sum('total_value');

        $retainerRevenue = (float) Project::where('type', 'retainer')
            ->whereIn('status', ['active', 'on_hold'])
            ->sum('retainer_monthly_amount') * 3;

        $scheduledMilestones = (float) Milestone::whereHas('project', fn ($q) => $q->whereIn('status', ['active', 'on_hold']))
            ->whereNull('invoice_id')
            ->whereNotNull('amount')
            ->where('amount', '>', 0)
            ->sum('amount');

        $recurringRevenue = (float) \App\Models\RecurringInvoiceSchedule::where('is_active', true)
            ->sum('amount') * 3;

        $totalForecast = $weightedPipeline + $retainerRevenue + $scheduledMilestones + $recurringRevenue;

        $pipelineByStage = $pipelineLeads->map(fn ($row) => [
            'stage' => ucwords(str_replace('_', ' ', $row->status)),
            'status' => $row->status,
            'count' => $row->cnt,
            'raw_value' => (float) $row->total_value,
            'weight' => self::STAGE_WEIGHTS[$row->status] ?? 0.1,
            'weighted_value' => round((float) $row->total_value * (self::STAGE_WEIGHTS[$row->status] ?? 0.1), 2),
        ])->values()->all();

        return [
            'total_forecast' => round($totalForecast, 2),
            'weighted_pipeline' => round($weightedPipeline, 2),
            'raw_pipeline' => round($rawPipeline, 2),
            'retainer_revenue' => round($retainerRevenue, 2),
            'scheduled_milestones' => round($scheduledMilestones, 2),
            'recurring_revenue' => round($recurringRevenue, 2),
            'pipeline_by_stage' => $pipelineByStage,
        ];
    }

    // ─── Conversion Funnel ──────────────────────────────────────

    private function funnel(): array
    {
        $stages = ['inquiry', 'qualified', 'proposal_sent', 'negotiating', 'won'];
        $totalLeads = Lead::count();

        return collect($stages)->map(function ($stage) use ($totalLeads) {
            $currentOrder = self::STAGE_ORDER[$stage];
            $reachedStages = collect(self::STAGE_ORDER)
                ->filter(fn ($o) => $o >= $currentOrder)
                ->keys()
                ->all();

            $reached = Lead::whereIn('status', $reachedStages)->count();
            $current = Lead::where('status', $stage)->count();

            return [
                'stage' => $stage,
                'label' => ucwords(str_replace('_', ' ', $stage)),
                'current' => $current,
                'reached' => $reached,
                'conversion_pct' => $totalLeads > 0 ? round($reached / $totalLeads * 100, 1) : 0,
            ];
        })->values()->all();
    }

    // ─── Monthly Trend ──────────────────────────────────────────

    private function monthlyTrend(CarbonInterface $now): array
    {
        $sixMonthsAgo = $now->copy()->subMonths(5)->startOfMonth();

        $raw = LeadActivity::where('type', 'status_change')
            ->where('created_at', '>=', $sixMonthsAgo)
            ->whereRaw("JSON_EXTRACT(metadata, '$.to') IN ('won', 'lost')")
            ->selectRaw("strftime('%Y-%m', created_at) as month, JSON_EXTRACT(metadata, '$.to') as outcome, COUNT(*) as cnt")
            ->groupByRaw("strftime('%Y-%m', created_at), JSON_EXTRACT(metadata, '$.to')")
            ->get();

        // Build all 6 months even if empty
        $months = collect();
        for ($i = 5; $i >= 0; $i--) {
            $m = $now->copy()->subMonths($i)->format('Y-m');
            $monthRows = $raw->where('month', $m);
            $months->push([
                'month' => $m,
                'won' => (int) $monthRows->where('outcome', '"won"')->sum('cnt'),
                'lost' => (int) $monthRows->where('outcome', '"lost"')->sum('cnt'),
                'won_value' => (float) Lead::where('status', 'won')
                    ->whereRaw("strftime('%Y-%m', updated_at) = ?", [$m])
                    ->sum('estimated_value'),
            ]);
        }

        return $months->all();
    }

    // ─── Deal Velocity ──────────────────────────────────────────

    private function velocity(): array
    {
        $stages = ['inquiry', 'qualified', 'proposal_sent', 'negotiating'];
        $wonLeadIds = Lead::where('status', 'won')->pluck('id');

        $stageData = collect($stages)->map(function ($stage) use ($wonLeadIds) {
            if ($wonLeadIds->isEmpty()) {
                return ['stage' => $stage, 'label' => ucwords(str_replace('_', ' ', $stage)), 'avg_days' => 0, 'median_days' => 0, 'count' => 0];
            }

            $currentOrder = self::STAGE_ORDER[$stage];
            $nextStages = collect(self::STAGE_ORDER)->filter(fn ($o) => $o > $currentOrder)->keys()->all();

            $transitions = LeadActivity::whereIn('lead_id', $wonLeadIds)
                ->where('type', 'status_change')
                ->whereRaw("JSON_EXTRACT(metadata, '$.from') = ?", [$stage])
                ->whereRaw("JSON_EXTRACT(metadata, '$.to') IN ('" . implode("','", $nextStages) . "')")
                ->get();

            $durations = $transitions->map(function ($exitActivity) use ($stage) {
                if ($stage === 'inquiry') {
                    $lead = Lead::find($exitActivity->lead_id);
                    return $lead ? $lead->created_at->diffInDays($exitActivity->created_at) : null;
                }

                $entryActivity = LeadActivity::where('lead_id', $exitActivity->lead_id)
                    ->where('type', 'status_change')
                    ->whereRaw("JSON_EXTRACT(metadata, '$.to') = ?", [$stage])
                    ->where('created_at', '<=', $exitActivity->created_at)
                    ->orderByDesc('created_at')
                    ->first();

                return $entryActivity ? $entryActivity->created_at->diffInDays($exitActivity->created_at) : null;
            })->filter()->values();

            return [
                'stage' => $stage,
                'label' => ucwords(str_replace('_', ' ', $stage)),
                'avg_days' => $durations->isNotEmpty() ? round($durations->avg(), 1) : 0,
                'median_days' => $durations->isNotEmpty() ? round($durations->median(), 1) : 0,
                'count' => $durations->count(),
            ];
        })->values()->all();

        $totalAvgCycle = collect($stageData)->sum('avg_days');

        // Bottlenecked leads
        $bottlenecks = Lead::whereNotIn('status', ['won', 'lost'])
            ->get()
            ->filter(function ($lead) use ($stageData) {
                $stageVelocity = collect($stageData)->firstWhere('stage', $lead->status);
                if (! $stageVelocity || $stageVelocity['avg_days'] == 0) {
                    return false;
                }

                $days = $lead->staleDays();

                return $days !== null && $days > $stageVelocity['avg_days'];
            })
            ->map(fn ($lead) => [
                'id' => $lead->id,
                'company_name' => $lead->company_name,
                'status' => $lead->status,
                'days_in_stage' => $lead->staleDays(),
                'estimated_value' => $lead->estimated_value,
                'currency' => $lead->currency,
            ])
            ->sortByDesc('days_in_stage')
            ->values()
            ->take(10)
            ->all();

        return [
            'stages' => $stageData,
            'total_avg_cycle' => $totalAvgCycle,
            'bottlenecks' => $bottlenecks,
        ];
    }

    // ─── Source ROI ──────────────────────────────────────────────

    private function sourceRoi(): array
    {
        return Lead::selectRaw("
                COALESCE(source, 'unknown') as source,
                COUNT(*) as total,
                SUM(CASE WHEN status = 'won' THEN 1 ELSE 0 END) as won,
                SUM(CASE WHEN status = 'lost' THEN 1 ELSE 0 END) as lost,
                COALESCE(SUM(CASE WHEN status = 'won' THEN estimated_value ELSE 0 END), 0) as won_value,
                COALESCE(SUM(CASE WHEN status NOT IN ('won', 'lost') THEN 1 ELSE 0 END), 0) as active
            ")
            ->groupBy('source')
            ->get()
            ->map(fn ($row) => [
                'source' => ucwords(str_replace('_', ' ', $row->source)),
                'total' => (int) $row->total,
                'won' => (int) $row->won,
                'lost' => (int) $row->lost,
                'active' => (int) $row->active,
                'won_value' => (float) $row->won_value,
                'conversion_rate' => $row->total > 0 ? round($row->won / $row->total * 100, 1) : 0,
                'avg_deal_size' => $row->won > 0 ? round((float) $row->won_value / $row->won) : 0,
            ])
            ->sortByDesc('won_value')
            ->values()
            ->all();
    }

    // ─── Win/Loss Reasons ───────────────────────────────────────

    private function reasonBreakdown(string $status, string $field): array
    {
        return Lead::where('status', $status)
            ->whereNotNull($field)
            ->selectRaw("{$field} as reason, COUNT(*) as cnt, COALESCE(SUM(estimated_value), 0) as total_value")
            ->groupBy($field)
            ->orderByDesc('cnt')
            ->get()
            ->map(fn ($row) => [
                'reason' => $row->reason,
                'label' => ucwords(str_replace('_', ' ', $row->reason)),
                'count' => (int) $row->cnt,
                'total_value' => (float) $row->total_value,
            ])
            ->values()
            ->all();
    }

    // ─── Recent Lost ────────────────────────────────────────────

    private function recentLost(): array
    {
        return Lead::where('status', 'lost')
            ->select('id', 'company_name', 'estimated_value', 'currency', 'source', 'lost_reason', 'reason_note', 'created_at')
            ->orderByDesc('updated_at')
            ->limit(10)
            ->get()
            ->toArray();
    }

    // ─── Helpers ────────────────────────────────────────────────

    private function avgDealCycle(): int
    {
        $wonLeadIds = Lead::where('status', 'won')->pluck('id');

        if ($wonLeadIds->isEmpty()) {
            return 0;
        }

        $cycles = LeadActivity::whereIn('lead_id', $wonLeadIds)
            ->where('type', 'status_change')
            ->whereRaw("JSON_EXTRACT(metadata, '$.to') = 'won'")
            ->get()
            ->map(function ($activity) {
                $lead = Lead::find($activity->lead_id);

                return $lead ? $lead->created_at->diffInDays($activity->created_at) : null;
            })
            ->filter();

        return $cycles->isNotEmpty() ? (int) round($cycles->avg()) : 0;
    }
}
