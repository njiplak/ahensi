<?php

namespace App\Http\Controllers;

use App\Models\Lead;
use App\Models\LeadActivity;
use App\Models\LeadFollowUp;
use App\Models\Proposal;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function data(): JsonResponse
    {
        $userId = auth()->id();

        // ── Follow-ups ──
        $todayFollowUps = LeadFollowUp::with('lead:id,company_name,status', 'assignee:id,name')
            ->whereNull('completed_at')
            ->where('due_date', today()->toDateString())
            ->orderBy('due_date')
            ->get();

        $overdueFollowUps = LeadFollowUp::with('lead:id,company_name,status', 'assignee:id,name')
            ->whereNull('completed_at')
            ->where('due_date', '<', today()->toDateString())
            ->orderBy('due_date')
            ->get();

        $upcomingFollowUps = LeadFollowUp::with('lead:id,company_name,status', 'assignee:id,name')
            ->whereNull('completed_at')
            ->where('due_date', '>', today()->toDateString())
            ->where('due_date', '<=', today()->addDays(7)->toDateString())
            ->orderBy('due_date')
            ->limit(10)
            ->get();

        // ── Stale leads ──
        $activeLeads = Lead::with('assignee:id,name')
            ->whereNotIn('status', ['won', 'lost'])
            ->get();

        $staleLeads = $activeLeads->filter(fn ($lead) => $lead->staleLevel() === 'stale')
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
            ->values();

        // ── Pipeline summary ──
        $pipelineSummary = Lead::selectRaw("status, COUNT(*) as cnt, COALESCE(SUM(estimated_value), 0) as total_value")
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

        $totalPipeline = $pipelineSummary->sum('total_value');
        $totalActiveLeads = $pipelineSummary->sum('count');

        // ── Revenue goal ──
        $goalSetting = Setting::where('key', 'sales_revenue_goal')->first();
        $revenueGoal = $goalSetting ? json_decode($goalSetting->value, true) : null;

        $currentMonthWon = Lead::where('status', 'won')
            ->whereMonth('updated_at', now()->month)
            ->whereYear('updated_at', now()->year)
            ->sum('estimated_value');

        $currentQuarterWon = Lead::where('status', 'won')
            ->where('updated_at', '>=', now()->startOfQuarter())
            ->sum('estimated_value');

        // ── Recent wins/losses ──
        $recentActivity = LeadActivity::with('lead:id,company_name,estimated_value,currency,won_reason,lost_reason', 'user:id,name')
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
            ]);

        // ── Proposals awaiting response ──
        $pendingProposals = Proposal::with('lead:id,company_name', 'client:id,name')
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
            ]);

        // ── Lost deal re-engagement candidates ──
        $reEngagementDays = 90;
        $reEngagementCandidates = Lead::where('status', 'lost')
            ->where('updated_at', '<=', now()->subDays($reEngagementDays))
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
            ]);

        // ── Win rate trend (last 3 months vs prior 3 months) ──
        $recentWon = Lead::where('status', 'won')->where('updated_at', '>=', now()->subMonths(3))->count();
        $recentLost = Lead::where('status', 'lost')->where('updated_at', '>=', now()->subMonths(3))->count();
        $recentWinRate = ($recentWon + $recentLost) > 0 ? round($recentWon / ($recentWon + $recentLost) * 100, 1) : 0;

        $priorWon = Lead::where('status', 'won')->whereBetween('updated_at', [now()->subMonths(6), now()->subMonths(3)])->count();
        $priorLost = Lead::where('status', 'lost')->whereBetween('updated_at', [now()->subMonths(6), now()->subMonths(3)])->count();
        $priorWinRate = ($priorWon + $priorLost) > 0 ? round($priorWon / ($priorWon + $priorLost) * 100, 1) : 0;

        return response()->json([
            'follow_ups' => [
                'today' => $todayFollowUps,
                'overdue' => $overdueFollowUps,
                'upcoming' => $upcomingFollowUps,
            ],
            'stale_leads' => $staleLeads,
            'pipeline' => [
                'stages' => $pipelineSummary,
                'total_value' => $totalPipeline,
                'total_leads' => $totalActiveLeads,
            ],
            'revenue' => [
                'goal' => $revenueGoal,
                'current_month_won' => (float) $currentMonthWon,
                'current_quarter_won' => (float) $currentQuarterWon,
            ],
            'recent_activity' => $recentActivity,
            'pending_proposals' => $pendingProposals,
            're_engagement' => $reEngagementCandidates,
            'win_rate' => [
                'recent' => $recentWinRate,
                'prior' => $priorWinRate,
                'trend' => $recentWinRate - $priorWinRate,
            ],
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
}
