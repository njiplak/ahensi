<?php

namespace App\Http\Controllers\Lead;

use App\Contract\Lead\LeadContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\LeadRequest;
use App\Models\Lead;
use App\Models\LeadActivity;
use App\Models\LeadFollowUp;
use App\Models\User;
use App\Utils\WebResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class LeadController extends Controller
{
    protected LeadContract $service;

    public function __construct(LeadContract $service)
    {
        $this->service = $service;
    }

    public function index()
    {
        return Inertia::render(component: 'lead/index');
    }

    public function fetch()
    {
        $data = $this->service->all(
            allowedFilters: ['company_name', 'status', 'source', 'industry'],
            allowedSorts: ['company_name', 'status', 'estimated_value', 'created_at'],
            withPaginate: true,
            perPage: request()->get('per_page', 10)
        );
        return response()->json($data);
    }

    public function create()
    {
        return Inertia::render('lead/form', [
            'users' => $this->getUserOptions(),
        ]);
    }

    public function store(LeadRequest $request)
    {
        $payloads = $request->validated();
        $payloads['created_by'] = auth()->id();
        $data = $this->service->create($payloads);
        return WebResponse::response($data, 'backoffice.lead.index');
    }

    public function show($id)
    {
        $data = $this->service->find($id);

        if ($data instanceof \Exception) {
            return WebResponse::response($data, 'backoffice.lead.index');
        }

        $data->load('contacts', 'followUps.assignee:id,name', 'followUps.creator:id,name');

        return Inertia::render('lead/form', [
            'lead' => $data,
            'users' => $this->getUserOptions(),
            'leadScore' => $this->computeLeadScore($data),
            'wonReasons' => Lead::WON_REASONS,
            'lostReasons' => Lead::LOST_REASONS,
        ]);
    }

    public function update(LeadRequest $request, $id)
    {
        $existing = Lead::findOrFail($id);
        $payloads = $request->validated();

        $data = $this->service->update($id, $payloads);

        $this->logChanges($existing, $payloads);

        return WebResponse::response($data, 'backoffice.lead.index');
    }

    private function logChanges(Lead $existing, array $payloads): void
    {
        if (isset($payloads['status']) && $existing->status !== $payloads['status']) {
            LeadActivity::create([
                'lead_id' => $existing->id,
                'user_id' => auth()->id(),
                'type' => 'status_change',
                'description' => "Status changed from {$existing->status} to {$payloads['status']}",
                'metadata' => ['from' => $existing->status, 'to' => $payloads['status']],
            ]);
        }

        $oldAssignee = $existing->assigned_to;
        $newAssignee = $payloads['assigned_to'] ?? null;
        if ($oldAssignee != $newAssignee) {
            $fromName = $oldAssignee ? User::find($oldAssignee)?->name ?? 'Unknown' : 'Unassigned';
            $toName = $newAssignee ? User::find($newAssignee)?->name ?? 'Unknown' : 'Unassigned';
            LeadActivity::create([
                'lead_id' => $existing->id,
                'user_id' => auth()->id(),
                'type' => 'assignment_change',
                'description' => "Assignment changed from {$fromName} to {$toName}",
                'metadata' => ['from' => $oldAssignee, 'to' => $newAssignee ? (int) $newAssignee : null],
            ]);
        }
    }

    public function updateStatus(Request $request, $id): JsonResponse
    {
        $rules = [
            'status' => ['required', 'string', Rule::in(['inquiry', 'qualified', 'proposal_sent', 'negotiating', 'won', 'lost'])],
        ];

        if ($request->status === 'won') {
            $rules['won_reason'] = ['required', 'string', Rule::in(Lead::WON_REASONS)];
            $rules['reason_note'] = ['nullable', 'string', 'max:1000'];
        } elseif ($request->status === 'lost') {
            $rules['lost_reason'] = ['required', 'string', Rule::in(Lead::LOST_REASONS)];
            $rules['reason_note'] = ['nullable', 'string', 'max:1000'];
        }

        $request->validate($rules);

        $lead = Lead::findOrFail($id);
        $oldStatus = $lead->status;

        if ($oldStatus === $request->status) {
            return response()->json(['message' => 'No change.', 'data' => $lead->load('assignee')]);
        }

        $lead->status = $request->status;

        if ($request->status === 'won') {
            $lead->won_reason = $request->won_reason;
            $lead->lost_reason = null;
            $lead->reason_note = $request->reason_note;
        } elseif ($request->status === 'lost') {
            $lead->lost_reason = $request->lost_reason;
            $lead->won_reason = null;
            $lead->reason_note = $request->reason_note;
        }

        $lead->save();

        $reasonLabel = $request->status === 'won'
            ? $request->won_reason
            : ($request->status === 'lost' ? $request->lost_reason : null);

        LeadActivity::create([
            'lead_id' => $lead->id,
            'user_id' => auth()->id(),
            'type' => 'status_change',
            'description' => "Status changed from {$oldStatus} to {$request->status}"
                . ($reasonLabel ? " (reason: {$reasonLabel})" : ''),
            'metadata' => array_filter([
                'from' => $oldStatus,
                'to' => $request->status,
                'reason' => $reasonLabel,
                'reason_note' => $request->reason_note,
            ]),
        ]);

        return response()->json(['message' => 'Status updated.', 'data' => $lead->load('assignee')]);
    }

    public function fetchPipeline(): JsonResponse
    {
        $leads = Lead::with('assignee:id,name')
            ->withCount('activities')
            ->orderByDesc('updated_at')
            ->get();

        $leads->each(function ($lead) {
            $lead->lead_score = $this->computeLeadScore($lead)['score'];
            $lead->stale_days = $lead->staleDays();
            $lead->stale_level = $lead->staleLevel();
            $lead->overdue_follow_ups = $lead->followUps()
                ->whereNull('completed_at')
                ->where('due_date', '<', now()->toDateString())
                ->count();
            $lead->pending_follow_ups = $lead->followUps()
                ->whereNull('completed_at')
                ->count();
        });

        return response()->json(['items' => $leads]);
    }

    public function sourceAnalytics(): JsonResponse
    {
        $grouped = Lead::selectRaw("source, status, COUNT(*) as cnt, COALESCE(SUM(estimated_value), 0) as total_value")
            ->groupBy('source', 'status')
            ->get();

        $sources = ['referral', 'organic', 'ads', 'cold_outreach', 'social_media', 'other'];
        $analytics = collect($sources)->map(function ($source) use ($grouped) {
            $rows = $grouped->where('source', $source);
            $total = $rows->sum('cnt');
            $totalValue = $rows->sum('total_value');
            $won = $rows->where('status', 'won')->sum('cnt');
            $lost = $rows->where('status', 'lost')->sum('cnt');

            return [
                'source' => $source,
                'label' => ucwords(str_replace('_', ' ', $source)),
                'total' => $total,
                'total_value' => $totalValue,
                'avg_value' => $total > 0 ? round($totalValue / $total) : 0,
                'won' => $won,
                'lost' => $lost,
                'active' => $total - $won - $lost,
                'conversion_rate' => $total > 0 ? round(($won / $total) * 100, 1) : 0,
            ];
        })->values()->all();

        $totalLeads = Lead::count();
        $totalValue = Lead::sum('estimated_value') ?? 0;
        $totalWon = Lead::where('status', 'won')->count();

        return response()->json([
            'data' => $analytics,
            'summary' => [
                'total_leads' => $totalLeads,
                'total_value' => $totalValue,
                'total_won' => $totalWon,
                'overall_conversion' => $totalLeads > 0 ? round(($totalWon / $totalLeads) * 100, 1) : 0,
            ],
        ]);
    }

    public function dealAnalytics(): JsonResponse
    {
        $totalDeals = Lead::whereIn('status', ['won', 'lost'])->count();
        $wonDeals = Lead::where('status', 'won')->count();
        $lostDeals = Lead::where('status', 'lost')->count();
        $winRate = $totalDeals > 0 ? round(($wonDeals / $totalDeals) * 100, 1) : 0;

        $avgWonValue = Lead::where('status', 'won')->avg('estimated_value') ?? 0;
        $totalWonValue = Lead::where('status', 'won')->sum('estimated_value') ?? 0;
        $totalLostValue = Lead::where('status', 'lost')->sum('estimated_value') ?? 0;

        // Time to close: avg days from created_at to the last status_change activity with to=won
        $wonLeadIds = Lead::where('status', 'won')->pluck('id');
        $avgTimeToClose = 0;
        if ($wonLeadIds->isNotEmpty()) {
            $closeTimes = LeadActivity::whereIn('lead_id', $wonLeadIds)
                ->where('type', 'status_change')
                ->whereRaw("JSON_EXTRACT(metadata, '$.to') = 'won'")
                ->get()
                ->map(function ($activity) {
                    $lead = Lead::find($activity->lead_id);
                    if (!$lead) return null;
                    return $lead->created_at->diffInDays($activity->created_at);
                })
                ->filter()
                ->values();

            $avgTimeToClose = $closeTimes->isNotEmpty() ? round($closeTimes->avg()) : 0;
        }

        // Lost reasons breakdown
        $lostReasonBreakdown = Lead::where('status', 'lost')
            ->whereNotNull('lost_reason')
            ->selectRaw("lost_reason, COUNT(*) as cnt, COALESCE(SUM(estimated_value), 0) as total_value")
            ->groupBy('lost_reason')
            ->orderByDesc('cnt')
            ->get()
            ->map(fn ($row) => [
                'reason' => $row->lost_reason,
                'label' => ucwords(str_replace('_', ' ', $row->lost_reason)),
                'count' => $row->cnt,
                'total_value' => (float) $row->total_value,
            ])
            ->values()
            ->all();

        // Won reasons breakdown
        $wonReasonBreakdown = Lead::where('status', 'won')
            ->whereNotNull('won_reason')
            ->selectRaw("won_reason, COUNT(*) as cnt, COALESCE(SUM(estimated_value), 0) as total_value")
            ->groupBy('won_reason')
            ->orderByDesc('cnt')
            ->get()
            ->map(fn ($row) => [
                'reason' => $row->won_reason,
                'label' => ucwords(str_replace('_', ' ', $row->won_reason)),
                'count' => $row->cnt,
                'total_value' => (float) $row->total_value,
            ])
            ->values()
            ->all();

        $lostLeads = Lead::where('status', 'lost')
            ->select('id', 'company_name', 'estimated_value', 'source', 'lost_reason', 'reason_note', 'notes', 'created_at')
            ->orderByDesc('created_at')
            ->limit(50)
            ->get();

        // Pipeline conversion funnel
        $statuses = ['inquiry', 'qualified', 'proposal_sent', 'negotiating', 'won'];
        $funnel = collect($statuses)->map(function ($status) {
            $count = Lead::where('status', $status)->count();
            // Include leads that have passed through this stage (current or later stage)
            $stageOrder = ['inquiry' => 0, 'qualified' => 1, 'proposal_sent' => 2, 'negotiating' => 3, 'won' => 4, 'lost' => 5];
            $currentOrder = $stageOrder[$status] ?? 0;

            $reachedCount = Lead::whereIn('status', collect($stageOrder)
                ->filter(fn ($order) => $order >= $currentOrder)
                ->keys()
                ->all()
            )->count();

            return [
                'stage' => $status,
                'label' => ucwords(str_replace('_', ' ', $status)),
                'current_count' => $count,
                'reached_count' => $reachedCount,
            ];
        })->values()->all();

        // Won deals by source
        $wonBySource = Lead::where('status', 'won')
            ->selectRaw("COALESCE(source, 'unknown') as source, COUNT(*) as count, COALESCE(SUM(estimated_value), 0) as total_value")
            ->groupBy('source')
            ->get()
            ->map(fn ($row) => [
                'source' => ucwords(str_replace('_', ' ', $row->source)),
                'count' => $row->count,
                'total_value' => (float) $row->total_value,
            ])
            ->values()
            ->all();

        // Monthly won/lost trend (last 6 months)
        $sixMonthsAgo = now()->subMonths(5)->startOfMonth();
        $monthlyTrend = LeadActivity::where('type', 'status_change')
            ->where('created_at', '>=', $sixMonthsAgo)
            ->whereRaw("JSON_EXTRACT(metadata, '$.to') IN ('won', 'lost')")
            ->selectRaw("DATE_FORMAT(created_at, '%Y-%m') as month, JSON_EXTRACT(metadata, '$.to') as outcome, COUNT(*) as count")
            ->groupByRaw("DATE_FORMAT(created_at, '%Y-%m'), JSON_EXTRACT(metadata, '$.to')")
            ->get()
            ->groupBy('month')
            ->map(function ($rows, $month) {
                $won = $rows->where('outcome', '"won"')->sum('count');
                $lost = $rows->where('outcome', '"lost"')->sum('count');
                return [
                    'month' => $month,
                    'won' => $won,
                    'lost' => $lost,
                ];
            })
            ->values()
            ->sortBy('month')
            ->values()
            ->all();

        return response()->json([
            'summary' => [
                'total_deals' => $totalDeals,
                'won' => $wonDeals,
                'lost' => $lostDeals,
                'win_rate' => $winRate,
                'avg_deal_size' => round($avgWonValue),
                'total_won_value' => round($totalWonValue),
                'total_lost_value' => round($totalLostValue),
                'avg_time_to_close' => $avgTimeToClose,
            ],
            'funnel' => $funnel,
            'won_by_source' => $wonBySource,
            'monthly_trend' => $monthlyTrend,
            'lost_reason_breakdown' => $lostReasonBreakdown,
            'won_reason_breakdown' => $wonReasonBreakdown,
            'recent_lost' => $lostLeads,
        ]);
    }

    public function destroy($id)
    {
        $data = $this->service->destroy($id);
        return WebResponse::response($data, 'backoffice.lead.index');
    }

    public function destroy_bulk(Request $request)
    {
        $data = $this->service->bulkDeleteByIds($request->input('ids', []));
        return WebResponse::response($data, 'backoffice.lead.index');
    }

    private function computeLeadScore(Lead $lead): array
    {
        // Estimated Value (25%) — logarithmic scale, 100M IDR = 100
        $valueScore = 0;
        if ($lead->estimated_value && $lead->estimated_value > 0) {
            $valueScore = min(100, round(log10($lead->estimated_value) / log10(100_000_000) * 100));
        }

        // Data Completeness (20%) — how many optional fields are filled
        $optionalFields = ['contact_name', 'contact_role', 'email', 'phone', 'website', 'industry', 'source', 'estimated_value', 'assigned_to'];
        $filled = collect($optionalFields)->filter(fn ($f) => !empty($lead->{$f}))->count();
        $completenessScore = round(($filled / count($optionalFields)) * 100);

        // Source Quality (20%) — static weights per source
        $sourceWeights = [
            'referral' => 100,
            'organic' => 80,
            'social_media' => 60,
            'ads' => 50,
            'cold_outreach' => 30,
            'other' => 10,
        ];
        $sourceScore = $sourceWeights[$lead->source] ?? 0;

        // Engagement (20%) — activity count
        $activityCount = $lead->activities_count ?? $lead->activities()->count();
        $engagementScore = min(100, $activityCount * 10);

        // Recency (15%) — days since last activity or update
        $lastActivity = $lead->activities()->max('created_at');
        $lastTouch = $lastActivity ? max(strtotime($lastActivity), strtotime($lead->updated_at)) : strtotime($lead->updated_at);
        $daysSince = max(0, (time() - $lastTouch) / 86400);
        $recencyScore = max(0, round(100 - ($daysSince * 3.33)));

        $overall = round(
            ($valueScore * 0.25) + ($completenessScore * 0.20) + ($sourceScore * 0.20) + ($engagementScore * 0.20) + ($recencyScore * 0.15)
        );
        $overall = max(0, min(100, $overall));

        return [
            'score' => $overall,
            'estimated_value' => $valueScore,
            'data_completeness' => $completenessScore,
            'source_quality' => $sourceScore,
            'engagement' => $engagementScore,
            'recency' => $recencyScore,
        ];
    }

    public function checkDuplicate(Request $request): JsonResponse
    {
        $request->validate([
            'company_name' => ['nullable', 'string'],
            'email' => ['nullable', 'string'],
            'exclude_id' => ['nullable', 'integer'],
        ]);

        $matches = collect();

        if ($request->company_name && strlen($request->company_name) >= 3) {
            $byName = Lead::where('company_name', 'LIKE', '%' . $request->company_name . '%')
                ->when($request->exclude_id, fn ($q) => $q->where('id', '!=', $request->exclude_id))
                ->select('id', 'code', 'company_name', 'contact_name', 'status', 'email')
                ->limit(5)
                ->get()
                ->map(fn ($l) => array_merge($l->toArray(), ['match_type' => 'company_name']));
            $matches = $matches->merge($byName);
        }

        if ($request->email && strlen($request->email) >= 5) {
            $byEmail = Lead::where('email', $request->email)
                ->when($request->exclude_id, fn ($q) => $q->where('id', '!=', $request->exclude_id))
                ->whereNotIn('id', $matches->pluck('id')->all())
                ->select('id', 'code', 'company_name', 'contact_name', 'status', 'email')
                ->limit(5)
                ->get()
                ->map(fn ($l) => array_merge($l->toArray(), ['match_type' => 'email']));
            $matches = $matches->merge($byEmail);
        }

        return response()->json(['duplicates' => $matches->values()]);
    }

    public function dealVelocity(): JsonResponse
    {
        $stages = ['inquiry', 'qualified', 'proposal_sent', 'negotiating'];
        $stageOrder = ['inquiry' => 0, 'qualified' => 1, 'proposal_sent' => 2, 'negotiating' => 3, 'won' => 4];

        // Get all status_change activities for won leads to compute time in each stage
        $wonLeadIds = Lead::where('status', 'won')->pluck('id');

        $velocity = collect($stages)->map(function ($stage) use ($wonLeadIds, $stageOrder) {
            if ($wonLeadIds->isEmpty()) {
                return ['stage' => $stage, 'label' => ucwords(str_replace('_', ' ', $stage)), 'avg_days' => 0, 'count' => 0];
            }

            $currentOrder = $stageOrder[$stage];
            $nextStages = collect($stageOrder)->filter(fn ($o) => $o > $currentOrder)->keys()->all();

            // Find transitions OUT of this stage
            $transitions = LeadActivity::whereIn('lead_id', $wonLeadIds)
                ->where('type', 'status_change')
                ->whereRaw("JSON_EXTRACT(metadata, '$.from') = ?", [$stage])
                ->whereRaw("JSON_EXTRACT(metadata, '$.to') IN ('" . implode("','", $nextStages) . "')")
                ->get();

            // Find transitions INTO this stage (or use lead created_at for inquiry)
            $durations = $transitions->map(function ($exitActivity) use ($stage) {
                if ($stage === 'inquiry') {
                    $lead = Lead::find($exitActivity->lead_id);
                    if (!$lead) return null;
                    return $lead->created_at->diffInDays($exitActivity->created_at);
                }

                $entryActivity = LeadActivity::where('lead_id', $exitActivity->lead_id)
                    ->where('type', 'status_change')
                    ->whereRaw("JSON_EXTRACT(metadata, '$.to') = ?", [$stage])
                    ->where('created_at', '<=', $exitActivity->created_at)
                    ->orderByDesc('created_at')
                    ->first();

                if (!$entryActivity) return null;
                return $entryActivity->created_at->diffInDays($exitActivity->created_at);
            })->filter()->values();

            return [
                'stage' => $stage,
                'label' => ucwords(str_replace('_', ' ', $stage)),
                'avg_days' => $durations->isNotEmpty() ? round($durations->avg(), 1) : 0,
                'median_days' => $durations->isNotEmpty() ? round($durations->median(), 1) : 0,
                'count' => $durations->count(),
            ];
        })->values()->all();

        $totalAvgCycle = collect($velocity)->sum('avg_days');

        // Current active leads stuck above average
        $bottlenecks = Lead::whereNotIn('status', ['won', 'lost'])
            ->get()
            ->filter(function ($lead) use ($velocity) {
                $stageVelocity = collect($velocity)->firstWhere('stage', $lead->status);
                if (!$stageVelocity || $stageVelocity['avg_days'] == 0) return false;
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
            ->take(10);

        return response()->json([
            'velocity' => $velocity,
            'total_avg_cycle' => $totalAvgCycle,
            'bottlenecks' => $bottlenecks,
        ]);
    }

    public function enrichedPipeline(): JsonResponse
    {
        $leads = Lead::with('assignee:id,name')
            ->withCount('activities')
            ->orderByDesc('updated_at')
            ->get();

        // Historical conversion rates by source (computed once, not per-lead)
        $sourceConversion = Lead::selectRaw("source, COUNT(*) as total, SUM(CASE WHEN status = 'won' THEN 1 ELSE 0 END) as won")
            ->groupBy('source')
            ->get()
            ->keyBy('source')
            ->map(fn ($row) => [
                'won' => (int) $row->won,
                'total' => (int) $row->total,
            ]);

        $stageWeights = [
            'inquiry' => 0.10,
            'qualified' => 0.25,
            'proposal_sent' => 0.50,
            'negotiating' => 0.75,
        ];

        // Batch-load follow-up counts to avoid N+1
        $activeLeadIds = $leads->whereNotIn('status', ['won', 'lost'])->pluck('id');

        $overdueFollowUps = $activeLeadIds->isNotEmpty()
            ? LeadFollowUp::whereIn('lead_id', $activeLeadIds)
                ->whereNull('completed_at')
                ->where('due_date', '<', now()->toDateString())
                ->selectRaw('lead_id, COUNT(*) as cnt')
                ->groupBy('lead_id')
                ->pluck('cnt', 'lead_id')
            : collect();

        $pendingFollowUps = $activeLeadIds->isNotEmpty()
            ? LeadFollowUp::whereIn('lead_id', $activeLeadIds)
                ->whereNull('completed_at')
                ->selectRaw('lead_id, COUNT(*) as cnt')
                ->groupBy('lead_id')
                ->pluck('cnt', 'lead_id')
            : collect();

        // Batch-load latest proposal per lead
        $latestProposals = $activeLeadIds->isNotEmpty()
            ? \App\Models\Proposal::whereIn('lead_id', $activeLeadIds)
                ->orderByDesc('created_at')
                ->get()
                ->unique('lead_id')
                ->keyBy('lead_id')
            : collect();

        $leads->each(function ($lead) use ($sourceConversion, $stageWeights, $overdueFollowUps, $pendingFollowUps, $latestProposals) {
            $isClosed = in_array($lead->status, ['won', 'lost']);

            $lead->lead_score = $this->computeLeadScore($lead)['score'];

            if ($isClosed) {
                // Won/lost leads: only basic data, no enrichment
                $lead->stale_days = null;
                $lead->stale_level = null;
                $lead->win_probability = $lead->status === 'won' ? 100 : 0;
                $lead->next_action = null;
                $lead->overdue_follow_ups = 0;
                $lead->pending_follow_ups = 0;
                return;
            }

            $lead->stale_days = $lead->staleDays();
            $lead->stale_level = $lead->staleLevel();

            // Win probability
            $stageWeight = $stageWeights[$lead->status] ?? 0.1;
            $sourceRate = 0.3;
            if ($lead->source && $sourceConversion->has($lead->source)) {
                $sc = $sourceConversion[$lead->source];
                $sourceRate = $sc['total'] > 0 ? $sc['won'] / $sc['total'] : 0.3;
            }
            $scoreFactor = $lead->lead_score / 100;
            $lead->win_probability = round(($stageWeight * 0.5 + $sourceRate * 0.3 + $scoreFactor * 0.2) * 100, 0);

            // Follow-up counts (from batch query)
            $lead->overdue_follow_ups = $overdueFollowUps[$lead->id] ?? 0;
            $lead->pending_follow_ups = $pendingFollowUps[$lead->id] ?? 0;

            // Next best action (uses batch counts, no extra queries)
            $lead->next_action = $this->computeNextAction($lead, $lead->overdue_follow_ups, $lead->pending_follow_ups);

            // Proposal status (from batch query)
            $proposal = $latestProposals[$lead->id] ?? null;
            if ($proposal) {
                $lead->proposal_status = $proposal->status;
                $lead->proposal_viewed_at = $proposal->viewed_at?->toISOString();
            }
        });

        return response()->json(['items' => $leads]);
    }

    private function computeNextAction(Lead $lead, int $overdueCount = 0, int $pendingCount = 0): ?array
    {
        $staleDays = $lead->staleDays() ?? 0;
        $threshold = Lead::STALE_THRESHOLDS[$lead->status] ?? 7;

        if ($overdueCount > 0) {
            return ['type' => 'urgent', 'action' => 'Complete overdue follow-up', 'icon' => 'alert'];
        }

        if ($staleDays >= $threshold) {
            $actions = [
                'inquiry' => 'Qualify this lead or discard',
                'qualified' => 'Send a proposal',
                'proposal_sent' => 'Follow up on proposal',
                'negotiating' => 'Schedule a closing call',
            ];
            return ['type' => 'warning', 'action' => $actions[$lead->status] ?? 'Follow up', 'icon' => 'clock'];
        }

        if ($pendingCount === 0) {
            $actions = [
                'inquiry' => 'Schedule a discovery call',
                'qualified' => 'Prepare and send proposal',
                'proposal_sent' => 'Schedule a follow-up',
                'negotiating' => 'Schedule a decision call',
            ];
            return ['type' => 'info', 'action' => $actions[$lead->status] ?? 'Create a follow-up', 'icon' => 'plus'];
        }

        return null;
    }

    private function getUserOptions(): array
    {
        return User::select('id', 'name')->orderBy('name')->get()->toArray();
    }
}
