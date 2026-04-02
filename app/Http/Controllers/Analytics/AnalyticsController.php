<?php

namespace App\Http\Controllers\Analytics;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\Lead;
use App\Models\LeadActivity;
use App\Models\Milestone;
use App\Models\Project;
use App\Models\Task;
use App\Models\TimeEntry;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AnalyticsController extends Controller
{
    public function index()
    {
        return Inertia::render('analytics/index');
    }

    public function projectProfitability(): JsonResponse
    {
        $projects = Project::whereIn('status', ['active', 'on_hold', 'completed'])
            ->with('client:id,name')
            ->get();

        $projectIds = $projects->pluck('id')->all();

        // Revenue: sum of paid invoice totals per project
        // Since total is an accessor, load invoices with items
        $paidInvoices = Invoice::where('status', 'paid')
            ->whereIn('project_id', $projectIds)
            ->with('items')
            ->get()
            ->groupBy('project_id');

        // Cost (time): duration_minutes * user.hourly_cost_rate
        $timeCosts = TimeEntry::join('users', 'users.id', '=', 'time_entries.user_id')
            ->whereIn('time_entries.project_id', $projectIds)
            ->selectRaw('time_entries.project_id, COALESCE(SUM(time_entries.duration_minutes / 60.0 * COALESCE(users.hourly_cost_rate, 0)), 0) as total_cost')
            ->groupBy('time_entries.project_id')
            ->pluck('total_cost', 'project_id');

        // Cost (expenses): all expenses per project
        $expenseCosts = Expense::whereIn('project_id', $projectIds)
            ->selectRaw('project_id, COALESCE(SUM(amount), 0) as total_expenses')
            ->groupBy('project_id')
            ->pluck('total_expenses', 'project_id');

        // Hours per project
        $hours = TimeEntry::whereIn('project_id', $projectIds)
            ->selectRaw('project_id, COALESCE(SUM(duration_minutes), 0) as total_minutes, COALESCE(SUM(CASE WHEN is_billable = 1 THEN duration_minutes ELSE 0 END), 0) as billable_minutes')
            ->groupBy('project_id')
            ->get()
            ->keyBy('project_id');

        $data = $projects->map(function (Project $project) use ($paidInvoices, $timeCosts, $expenseCosts, $hours) {
            $revenue = ($paidInvoices[$project->id] ?? collect())->sum(fn ($inv) => $inv->total);
            $timeCost = (float) ($timeCosts[$project->id] ?? 0);
            $expenseCost = (float) ($expenseCosts[$project->id] ?? 0);
            $cost = $timeCost + $expenseCost;
            $profit = $revenue - $cost;
            $totalMinutes = $hours[$project->id]->total_minutes ?? 0;
            $billableMinutes = $hours[$project->id]->billable_minutes ?? 0;

            return [
                'id' => $project->id,
                'code' => $project->code,
                'name' => $project->name,
                'client_name' => $project->client?->name,
                'status' => $project->status,
                'type' => $project->type,
                'revenue' => round($revenue, 2),
                'cost' => round($cost, 2),
                'profit' => round($profit, 2),
                'margin_percent' => $revenue > 0 ? round(($profit / $revenue) * 100) : 0,
                'total_hours' => round($totalMinutes / 60, 1),
                'billable_hours' => round($billableMinutes / 60, 1),
            ];
        })->sortByDesc('profit')->values();

        return response()->json(['data' => $data]);
    }

    public function teamUtilization(Request $request): JsonResponse
    {
        $period = $request->get('period', 'week');

        switch ($period) {
            case 'month':
                $periodStart = Carbon::now()->startOfMonth()->toDateString();
                $periodEnd = Carbon::now()->endOfMonth()->toDateString();
                $capacityMultiplier = 4;
                break;
            case 'quarter':
                $periodStart = Carbon::now()->startOfQuarter()->toDateString();
                $periodEnd = Carbon::now()->endOfQuarter()->toDateString();
                $capacityMultiplier = 13;
                break;
            default: // week
                $periodStart = Carbon::now()->startOfWeek()->toDateString();
                $periodEnd = Carbon::now()->endOfWeek()->toDateString();
                $capacityMultiplier = 1;
                break;
        }

        $users = User::where('status', 'active')
            ->select('id', 'name', 'job_title', 'department', 'capacity_hours_per_week')
            ->orderBy('name')
            ->get();

        $userIds = $users->pluck('id')->all();

        $hourStats = TimeEntry::whereIn('user_id', $userIds)
            ->whereBetween('date', [$periodStart, $periodEnd])
            ->selectRaw('user_id, COALESCE(SUM(duration_minutes), 0) as total_minutes, COALESCE(SUM(CASE WHEN is_billable = 1 THEN duration_minutes ELSE 0 END), 0) as billable_minutes')
            ->groupBy('user_id')
            ->get()
            ->keyBy('user_id');

        $members = $users->map(function (User $user) use ($hourStats, $capacityMultiplier) {
            $capacity = $user->capacity_hours_per_week * $capacityMultiplier;
            $totalMinutes = $hourStats[$user->id]->total_minutes ?? 0;
            $billableMinutes = $hourStats[$user->id]->billable_minutes ?? 0;
            $totalHours = round($totalMinutes / 60, 1);
            $billableHours = round($billableMinutes / 60, 1);
            $nonBillableHours = round($totalHours - $billableHours, 1);

            return [
                'id' => $user->id,
                'name' => $user->name,
                'job_title' => $user->job_title,
                'department' => $user->department,
                'capacity' => $capacity,
                'total_hours' => $totalHours,
                'billable_hours' => $billableHours,
                'non_billable_hours' => $nonBillableHours,
                'utilization_percent' => $capacity > 0 ? round(($totalHours / $capacity) * 100) : 0,
                'billable_percent' => $capacity > 0 ? round(($billableHours / $capacity) * 100) : 0,
            ];
        });

        $totalCapacity = $members->sum('capacity');
        $totalActual = $members->sum('total_hours');
        $totalBillable = $members->sum('billable_hours');
        $memberCount = $members->count();

        $summary = [
            'total_capacity' => $totalCapacity,
            'total_actual' => $totalActual,
            'total_billable' => $totalBillable,
            'avg_utilization' => $memberCount > 0 ? round($members->avg('utilization_percent')) : 0,
            'avg_billable_percent' => $memberCount > 0 ? round($members->avg('billable_percent')) : 0,
            'target_benchmark' => 75,
            'member_count' => $memberCount,
        ];

        return response()->json(['data' => $members, 'summary' => $summary]);
    }

    public function budgetVsActual(): JsonResponse
    {
        $projects = Project::whereIn('status', ['active', 'on_hold', 'completed'])
            ->where(function ($q) {
                $q->whereNotNull('budget_amount')->where('budget_amount', '>', 0)
                    ->orWhere(function ($q2) {
                        $q2->whereNotNull('estimated_hours')->where('estimated_hours', '>', 0);
                    });
            })
            ->with('client:id,name')
            ->get();

        $projectIds = $projects->pluck('id')->all();

        // Actual time cost per project
        $timeCosts = TimeEntry::join('users', 'users.id', '=', 'time_entries.user_id')
            ->whereIn('time_entries.project_id', $projectIds)
            ->selectRaw('time_entries.project_id, COALESCE(SUM(time_entries.duration_minutes / 60.0 * COALESCE(users.hourly_cost_rate, 0)), 0) as total_cost')
            ->groupBy('time_entries.project_id')
            ->pluck('total_cost', 'project_id');

        // Actual expense cost per project
        $expenseCosts = Expense::whereIn('project_id', $projectIds)
            ->selectRaw('project_id, COALESCE(SUM(amount), 0) as total_expenses')
            ->groupBy('project_id')
            ->pluck('total_expenses', 'project_id');

        // Actual hours per project
        $actualHours = TimeEntry::whereIn('project_id', $projectIds)
            ->selectRaw('project_id, COALESCE(SUM(duration_minutes), 0) as total_minutes')
            ->groupBy('project_id')
            ->pluck('total_minutes', 'project_id');

        $data = $projects->map(function (Project $project) use ($timeCosts, $expenseCosts, $actualHours) {
            $budget = $project->budget_amount ? (float) $project->budget_amount : null;
            $estHours = $project->estimated_hours ? (float) $project->estimated_hours : null;
            $actCost = (float) ($timeCosts[$project->id] ?? 0) + (float) ($expenseCosts[$project->id] ?? 0);
            $actHours = round(($actualHours[$project->id] ?? 0) / 60, 1);

            return [
                'id' => $project->id,
                'code' => $project->code,
                'name' => $project->name,
                'client_name' => $project->client?->name,
                'status' => $project->status,
                'budget_amount' => $budget,
                'estimated_hours' => $estHours,
                'actual_cost' => round($actCost, 2),
                'actual_hours' => $actHours,
                'budget_remaining' => $budget !== null ? round($budget - $actCost, 2) : null,
                'hours_remaining' => $estHours !== null ? round($estHours - $actHours, 1) : null,
                'budget_percent' => $budget !== null && $budget > 0 ? round(($actCost / $budget) * 100) : null,
                'hours_percent' => $estHours !== null && $estHours > 0 ? round(($actHours / $estHours) * 100) : null,
            ];
        })->values();

        return response()->json(['data' => $data]);
    }

    public function billableRatio(): JsonResponse
    {
        // Agency-wide totals
        $totals = TimeEntry::selectRaw('
            COALESCE(SUM(duration_minutes), 0) as total_minutes,
            COALESCE(SUM(CASE WHEN is_billable = 1 THEN duration_minutes ELSE 0 END), 0) as billable_minutes
        ')->first();

        $totalHours = round($totals->total_minutes / 60, 1);
        $billableHours = round($totals->billable_minutes / 60, 1);
        $nonBillableHours = round($totalHours - $billableHours, 1);
        $ratio = $totalHours > 0 ? round(($billableHours / $totalHours) * 100) : 0;

        // Monthly trend (last 6 months)
        $sixMonthsAgo = Carbon::now()->subMonths(5)->startOfMonth()->toDateString();
        $monthly = TimeEntry::where('date', '>=', $sixMonthsAgo)
            ->selectRaw("
                DATE_FORMAT(date, '%Y-%m') as month,
                COALESCE(SUM(duration_minutes), 0) as total_minutes,
                COALESCE(SUM(CASE WHEN is_billable = 1 THEN duration_minutes ELSE 0 END), 0) as billable_minutes
            ")
            ->groupByRaw("DATE_FORMAT(date, '%Y-%m')")
            ->orderBy('month')
            ->get()
            ->map(function ($row) {
                $total = round($row->total_minutes / 60, 1);
                $billable = round($row->billable_minutes / 60, 1);
                return [
                    'month' => $row->month,
                    'total_hours' => $total,
                    'billable_hours' => $billable,
                    'non_billable_hours' => round($total - $billable, 1),
                    'ratio' => $total > 0 ? round(($billable / $total) * 100) : 0,
                ];
            });

        // By department
        $byDepartment = TimeEntry::join('users', 'users.id', '=', 'time_entries.user_id')
            ->selectRaw("
                COALESCE(users.department, 'Unassigned') as department,
                COALESCE(SUM(time_entries.duration_minutes), 0) as total_minutes,
                COALESCE(SUM(CASE WHEN time_entries.is_billable = 1 THEN time_entries.duration_minutes ELSE 0 END), 0) as billable_minutes
            ")
            ->groupByRaw("COALESCE(users.department, 'Unassigned')")
            ->get()
            ->map(function ($row) {
                $total = round($row->total_minutes / 60, 1);
                $billable = round($row->billable_minutes / 60, 1);
                return [
                    'department' => $row->department,
                    'total_hours' => $total,
                    'billable_hours' => $billable,
                    'non_billable_hours' => round($total - $billable, 1),
                    'ratio' => $total > 0 ? round(($billable / $total) * 100) : 0,
                ];
            });

        return response()->json([
            'summary' => [
                'total_hours' => $totalHours,
                'billable_hours' => $billableHours,
                'non_billable_hours' => $nonBillableHours,
                'billable_ratio' => $ratio,
                'target' => 75,
            ],
            'monthly' => $monthly,
            'by_department' => $byDepartment,
        ]);
    }

    public function revenueRecognition(): JsonResponse
    {
        $projects = Project::whereIn('status', ['active', 'on_hold', 'completed'])
            ->with('client:id,name')
            ->get();

        $projectIds = $projects->pluck('id')->all();

        // Invoiced amounts (total of paid invoices per project)
        $invoiced = Invoice::whereIn('project_id', $projectIds)
            ->where('status', '!=', 'cancelled')
            ->selectRaw('project_id, SUM(CASE WHEN status = \'paid\' THEN 1 ELSE 0 END) as paid_count')
            ->selectRaw('COUNT(*) as total_count')
            ->groupBy('project_id')
            ->get()
            ->keyBy('project_id');

        // Calculate invoiced totals (using items sum for accuracy)
        $invoicedTotals = Invoice::whereIn('project_id', $projectIds)
            ->where('status', '!=', 'cancelled')
            ->with('items')
            ->get()
            ->groupBy('project_id')
            ->map(function ($invoices) {
                $totalInvoiced = 0;
                $totalPaid = 0;
                foreach ($invoices as $inv) {
                    $subtotal = $inv->items->sum(fn ($i) => $i->quantity * $i->unit_price);
                    $totalInvoiced += $subtotal;
                    if ($inv->status === 'paid') {
                        $totalPaid += $subtotal;
                    }
                }
                return ['invoiced' => $totalInvoiced, 'paid' => $totalPaid];
            });

        // Earned revenue: completed milestones (amount) + billable hours (rate × hours)
        $milestoneEarned = \App\Models\Milestone::whereIn('project_id', $projectIds)
            ->whereIn('status', ['completed', 'approved'])
            ->whereNotNull('amount')
            ->selectRaw('project_id, COALESCE(SUM(amount), 0) as total')
            ->groupBy('project_id')
            ->pluck('total', 'project_id');

        $timeEarned = TimeEntry::whereIn('project_id', $projectIds)
            ->where('is_billable', true)
            ->where('is_running', false)
            ->selectRaw('project_id, COALESCE(SUM(duration_minutes * COALESCE(billable_rate, 0) / 60), 0) as total')
            ->groupBy('project_id')
            ->pluck('total', 'project_id');

        $data = $projects->map(function (Project $project) use ($invoicedTotals, $milestoneEarned, $timeEarned) {
            $totals = $invoicedTotals[$project->id] ?? ['invoiced' => 0, 'paid' => 0];
            $earned = (float) ($milestoneEarned[$project->id] ?? 0) + (float) ($timeEarned[$project->id] ?? 0);
            $invoicedAmount = (float) $totals['invoiced'];
            $paidAmount = (float) $totals['paid'];
            $gap = $earned - $invoicedAmount;

            return [
                'id' => $project->id,
                'name' => $project->name,
                'code' => $project->code,
                'client_name' => $project->client?->name ?? '-',
                'type' => $project->type,
                'status' => $project->status,
                'earned' => round($earned, 2),
                'invoiced' => round($invoicedAmount, 2),
                'paid' => round($paidAmount, 2),
                'gap' => round($gap, 2),
                'recognition_pct' => $earned > 0 ? round(($invoicedAmount / $earned) * 100) : ($invoicedAmount > 0 ? 100 : 0),
            ];
        })
        ->filter(fn ($p) => $p['earned'] > 0 || $p['invoiced'] > 0)
        ->sortByDesc('gap')
        ->values();

        $totalEarned = $data->sum('earned');
        $totalInvoiced = $data->sum('invoiced');
        $totalPaid = $data->sum('paid');
        $totalGap = $totalEarned - $totalInvoiced;

        return response()->json([
            'projects' => $data,
            'summary' => [
                'total_earned' => round($totalEarned, 2),
                'total_invoiced' => round($totalInvoiced, 2),
                'total_paid' => round($totalPaid, 2),
                'total_gap' => round($totalGap, 2),
                'recognition_pct' => $totalEarned > 0 ? round(($totalInvoiced / $totalEarned) * 100) : 0,
            ],
        ]);
    }

    // ─── Client LTV ───

    public function clientLtv(): JsonResponse
    {
        $clients = Client::whereIn('status', ['active', 'inactive'])
            ->withCount('projects')
            ->get();

        $clientIds = $clients->pluck('id')->all();

        $paidByClient = Invoice::where('status', 'paid')
            ->whereIn('client_id', $clientIds)
            ->with('items')
            ->get()
            ->groupBy('client_id')
            ->map(fn ($invoices) => $invoices->sum(fn ($inv) => $inv->total));

        $projectCountByClient = Project::whereIn('client_id', $clientIds)
            ->selectRaw('client_id, COUNT(*) as cnt')
            ->groupBy('client_id')
            ->pluck('cnt', 'client_id');

        $firstProjectByClient = Project::whereIn('client_id', $clientIds)
            ->selectRaw('client_id, MIN(created_at) as first_at')
            ->groupBy('client_id')
            ->pluck('first_at', 'client_id');

        $data = $clients->map(function (Client $client) use ($paidByClient, $projectCountByClient, $firstProjectByClient) {
            $ltv = (float) ($paidByClient[$client->id] ?? 0);
            $projectCount = (int) ($projectCountByClient[$client->id] ?? 0);
            $avgProjectValue = $projectCount > 0 ? round($ltv / $projectCount, 2) : 0;
            $firstProject = $firstProjectByClient[$client->id] ?? null;
            $tenureMonths = $firstProject ? Carbon::parse($firstProject)->diffInMonths(now()) : 0;

            return [
                'id' => $client->id,
                'name' => $client->name,
                'industry' => $client->industry,
                'status' => $client->status,
                'revenue_tier' => $client->revenue_tier,
                'ltv' => round($ltv, 2),
                'project_count' => $projectCount,
                'avg_project_value' => $avgProjectValue,
                'tenure_months' => $tenureMonths,
                'is_repeat' => $projectCount > 1,
            ];
        })->sortByDesc('ltv')->values();

        $totalLtv = $data->sum('ltv');
        $avgLtv = $data->count() > 0 ? round($totalLtv / $data->count()) : 0;
        $repeatRate = $data->count() > 0 ? round(($data->where('is_repeat', true)->count() / $data->count()) * 100, 1) : 0;

        return response()->json([
            'data' => $data,
            'summary' => [
                'total_ltv' => round($totalLtv, 2),
                'avg_ltv' => $avgLtv,
                'avg_project_value' => $data->count() > 0 ? round($data->avg('avg_project_value')) : 0,
                'repeat_rate' => $repeatRate,
                'client_count' => $data->count(),
            ],
        ]);
    }

    // ─── Client Concentration Risk ───

    public function clientConcentration(): JsonResponse
    {
        $totalRevenue = 0;
        $clientRevenues = [];

        $clients = Client::whereIn('status', ['active', 'inactive'])->get();

        foreach ($clients as $client) {
            $revenue = Invoice::where('client_id', $client->id)
                ->where('status', 'paid')
                ->with('items')
                ->get()
                ->sum(fn ($inv) => $inv->total);

            if ($revenue > 0) {
                $clientRevenues[] = [
                    'id' => $client->id,
                    'name' => $client->name,
                    'industry' => $client->industry,
                    'revenue' => round($revenue, 2),
                ];
                $totalRevenue += $revenue;
            }
        }

        usort($clientRevenues, fn ($a, $b) => $b['revenue'] <=> $a['revenue']);

        $cumulative = 0;
        foreach ($clientRevenues as &$cr) {
            $cr['share_pct'] = $totalRevenue > 0 ? round(($cr['revenue'] / $totalRevenue) * 100, 1) : 0;
            $cumulative += $cr['share_pct'];
            $cr['cumulative_pct'] = round($cumulative, 1);
            $cr['risk_level'] = $cr['share_pct'] > 30 ? 'high' : ($cr['share_pct'] > 15 ? 'medium' : 'low');
        }
        unset($cr);

        $topClientShare = !empty($clientRevenues) ? $clientRevenues[0]['share_pct'] : 0;
        $top3Share = collect($clientRevenues)->take(3)->sum('share_pct');
        $highRiskCount = collect($clientRevenues)->where('risk_level', 'high')->count();

        // HHI (Herfindahl-Hirschman Index) for concentration
        $hhi = collect($clientRevenues)->sum(fn ($c) => pow($c['share_pct'], 2));

        return response()->json([
            'data' => $clientRevenues,
            'summary' => [
                'total_revenue' => round($totalRevenue, 2),
                'client_count' => count($clientRevenues),
                'top_client_share' => $topClientShare,
                'top_3_share' => round($top3Share, 1),
                'high_risk_count' => $highRiskCount,
                'hhi' => round($hhi),
                'concentration_level' => $hhi > 2500 ? 'High' : ($hhi > 1500 ? 'Moderate' : 'Low'),
            ],
        ]);
    }

    // ─── Service Profitability ───

    public function serviceProfitability(): JsonResponse
    {
        // Revenue per service: from paid invoice items linked to services
        $invoiceRevenue = \App\Models\InvoiceItem::join('invoices', 'invoices.id', '=', 'invoice_items.invoice_id')
            ->where('invoices.status', 'paid')
            ->whereNotNull('invoice_items.service_id')
            ->selectRaw('invoice_items.service_id, SUM(invoice_items.quantity * invoice_items.unit_price) as revenue, COUNT(DISTINCT invoices.id) as invoice_count')
            ->groupBy('invoice_items.service_id')
            ->get()
            ->keyBy('service_id');

        // Proposal data per service: from proposal items (accepted proposals)
        $proposalData = \App\Models\ProposalItem::join('proposals', 'proposals.id', '=', 'proposal_items.proposal_id')
            ->where('proposals.status', 'accepted')
            ->whereNotNull('proposal_items.service_id')
            ->selectRaw('proposal_items.service_id, COUNT(DISTINCT proposals.id) as proposal_count, SUM(proposal_items.quantity * proposal_items.unit_price) as proposed_value, SUM(COALESCE(proposal_items.estimated_hours, 0)) as total_hours, SUM(COALESCE(proposal_items.estimated_hours, 0) * COALESCE(proposal_items.cost_rate, 0)) as est_cost')
            ->groupBy('proposal_items.service_id')
            ->get()
            ->keyBy('service_id');

        $services = \App\Models\Service::orderBy('name')->get();

        $data = $services->map(function ($service) use ($invoiceRevenue, $proposalData) {
            $rev = $invoiceRevenue[$service->id] ?? null;
            $prop = $proposalData[$service->id] ?? null;
            $revenue = (float) ($rev->revenue ?? 0);
            $estCost = (float) ($prop->est_cost ?? 0);
            $profit = $revenue - $estCost;
            $margin = $revenue > 0 ? round(($profit / $revenue) * 100, 1) : 0;

            return [
                'id' => $service->id,
                'name' => $service->name,
                'category' => $service->category,
                'base_price' => $service->base_price,
                'revenue' => round($revenue, 2),
                'est_cost' => round($estCost, 2),
                'profit' => round($profit, 2),
                'margin_pct' => $margin,
                'proposal_count' => (int) ($prop->proposal_count ?? 0),
                'invoice_count' => (int) ($rev->invoice_count ?? 0),
                'total_hours' => round((float) ($prop->total_hours ?? 0), 1),
            ];
        })->filter(fn ($s) => $s['revenue'] > 0 || $s['proposal_count'] > 0)
          ->sortByDesc('revenue')
          ->values();

        $totalRevenue = $data->sum('revenue');
        $totalCost = $data->sum('est_cost');
        $totalProfit = $totalRevenue - $totalCost;

        return response()->json([
            'data' => $data,
            'summary' => [
                'total_revenue' => round($totalRevenue, 2),
                'total_cost' => round($totalCost, 2),
                'total_profit' => round($totalProfit, 2),
                'avg_margin' => $totalRevenue > 0 ? round(($totalProfit / $totalRevenue) * 100, 1) : 0,
                'service_count' => $data->count(),
            ],
        ]);
    }

    // ─── Team Performance Metrics ───

    public function teamPerformance(): JsonResponse
    {
        $users = User::where('status', 'active')
            ->select('id', 'name', 'job_title', 'department')
            ->orderBy('name')
            ->get();

        $userIds = $users->pluck('id')->all();

        // Tasks completed
        $tasksCompleted = Task::whereIn('created_by', $userIds)
            ->orWhereHas('assignees', fn ($q) => $q->whereIn('users.id', $userIds))
            ->where('status', 'done')
            ->selectRaw('
                COALESCE((SELECT user_id FROM task_assignments WHERE task_assignments.task_id = tasks.id LIMIT 1), tasks.created_by) as uid
            ')
            ->get()
            ->groupBy('uid')
            ->map->count();

        // Use direct query for task stats per user via task_assignments
        $taskStats = \DB::table('task_assignments')
            ->join('tasks', 'tasks.id', '=', 'task_assignments.task_id')
            ->whereIn('task_assignments.user_id', $userIds)
            ->selectRaw("
                task_assignments.user_id,
                COUNT(*) as total_tasks,
                SUM(CASE WHEN tasks.status = 'done' THEN 1 ELSE 0 END) as completed_tasks,
                SUM(CASE WHEN tasks.status = 'done' AND tasks.due_date IS NOT NULL AND tasks.completed_at <= tasks.due_date THEN 1 ELSE 0 END) as on_time_tasks,
                SUM(CASE WHEN tasks.status = 'done' AND tasks.due_date IS NOT NULL THEN 1 ELSE 0 END) as tasks_with_due
            ")
            ->groupBy('task_assignments.user_id')
            ->get()
            ->keyBy('user_id');

        // Hours logged
        $hours = TimeEntry::whereIn('user_id', $userIds)
            ->selectRaw('user_id, COALESCE(SUM(duration_minutes), 0) as total_minutes, COALESCE(SUM(CASE WHEN is_billable = 1 THEN duration_minutes ELSE 0 END), 0) as billable_minutes')
            ->groupBy('user_id')
            ->get()
            ->keyBy('user_id');

        $data = $users->map(function (User $user) use ($taskStats, $hours) {
            $ts = $taskStats[$user->id] ?? null;
            $hr = $hours[$user->id] ?? null;

            $totalTasks = (int) ($ts->total_tasks ?? 0);
            $completedTasks = (int) ($ts->completed_tasks ?? 0);
            $onTimeTasks = (int) ($ts->on_time_tasks ?? 0);
            $tasksWithDue = (int) ($ts->tasks_with_due ?? 0);
            $onTimeRate = $tasksWithDue > 0 ? round(($onTimeTasks / $tasksWithDue) * 100) : 0;
            $completionRate = $totalTasks > 0 ? round(($completedTasks / $totalTasks) * 100) : 0;
            $totalHours = round(($hr->total_minutes ?? 0) / 60, 1);
            $billableHours = round(($hr->billable_minutes ?? 0) / 60, 1);

            return [
                'id' => $user->id,
                'name' => $user->name,
                'job_title' => $user->job_title,
                'department' => $user->department,
                'total_tasks' => $totalTasks,
                'completed_tasks' => $completedTasks,
                'completion_rate' => $completionRate,
                'on_time_rate' => $onTimeRate,
                'total_hours' => $totalHours,
                'billable_hours' => $billableHours,
                'billable_pct' => $totalHours > 0 ? round(($billableHours / $totalHours) * 100) : 0,
            ];
        })->sortByDesc('completed_tasks')->values();

        return response()->json([
            'data' => $data,
            'summary' => [
                'total_tasks_completed' => $data->sum('completed_tasks'),
                'total_hours_logged' => $data->sum('total_hours'),
                'avg_completion_rate' => $data->count() > 0 ? round($data->avg('completion_rate')) : 0,
                'avg_on_time_rate' => $data->count() > 0 ? round($data->avg('on_time_rate')) : 0,
                'member_count' => $data->count(),
            ],
        ]);
    }

    // ─── Revenue Forecasting ───

    public function revenueForecasting(): JsonResponse
    {
        // 1. Pipeline value: leads in active stages × win rate
        $pipelineLeads = Lead::whereNotIn('status', ['won', 'lost'])
            ->selectRaw("status, COUNT(*) as cnt, COALESCE(SUM(estimated_value), 0) as total_value")
            ->groupBy('status')
            ->get();

        $totalWon = Lead::where('status', 'won')->count();
        $totalClosed = Lead::whereIn('status', ['won', 'lost'])->count();
        $historicalWinRate = $totalClosed > 0 ? $totalWon / $totalClosed : 0.3;

        $stageWeights = [
            'inquiry' => 0.1,
            'qualified' => 0.25,
            'proposal_sent' => 0.5,
            'negotiating' => 0.75,
        ];

        $weightedPipeline = $pipelineLeads->sum(function ($row) use ($stageWeights) {
            $weight = $stageWeights[$row->status] ?? 0.1;
            return (float) $row->total_value * $weight;
        });

        $rawPipeline = $pipelineLeads->sum('total_value');

        // 2. Contracted retainers: active retainer projects × monthly amount × 3 months
        $retainerRevenue = Project::where('type', 'retainer')
            ->whereIn('status', ['active', 'on_hold'])
            ->sum('retainer_monthly_amount') * 3;

        // 3. Scheduled milestones: unbilled milestones on active projects
        $scheduledMilestones = Milestone::whereHas('project', fn ($q) => $q->whereIn('status', ['active', 'on_hold']))
            ->whereNull('invoice_id')
            ->whereNotNull('amount')
            ->where('amount', '>', 0)
            ->sum('amount');

        // 4. Recurring invoices: active schedules × 3 months
        $recurringRevenue = \App\Models\RecurringInvoiceSchedule::where('is_active', true)
            ->sum('amount') * 3;

        $totalForecast = $weightedPipeline + $retainerRevenue + $scheduledMilestones + $recurringRevenue;

        // Monthly breakdown for pipeline stages
        $pipelineByStage = $pipelineLeads->map(fn ($row) => [
            'stage' => ucwords(str_replace('_', ' ', $row->status)),
            'count' => $row->cnt,
            'raw_value' => (float) $row->total_value,
            'weight' => $stageWeights[$row->status] ?? 0.1,
            'weighted_value' => round((float) $row->total_value * ($stageWeights[$row->status] ?? 0.1), 2),
        ])->values()->all();

        return response()->json([
            'summary' => [
                'total_forecast' => round($totalForecast, 2),
                'weighted_pipeline' => round($weightedPipeline, 2),
                'raw_pipeline' => round($rawPipeline, 2),
                'retainer_revenue' => round($retainerRevenue, 2),
                'scheduled_milestones' => round($scheduledMilestones, 2),
                'recurring_revenue' => round($recurringRevenue, 2),
                'historical_win_rate' => round($historicalWinRate * 100, 1),
            ],
            'pipeline_by_stage' => $pipelineByStage,
        ]);
    }

    // ─── Sales Pipeline Analytics ───

    public function salesPipeline(): JsonResponse
    {
        $stages = ['inquiry', 'qualified', 'proposal_sent', 'negotiating', 'won', 'lost'];

        // Current counts per stage
        $stageCounts = Lead::selectRaw("status, COUNT(*) as cnt, COALESCE(SUM(estimated_value), 0) as total_value")
            ->groupBy('status')
            ->pluck('cnt', 'status');

        $stageValues = Lead::selectRaw("status, COALESCE(SUM(estimated_value), 0) as total_value")
            ->groupBy('status')
            ->pluck('total_value', 'status');

        // Conversion rates between stages
        $totalLeads = Lead::count();
        $funnelData = collect($stages)->map(function ($stage) use ($stageCounts, $stageValues, $totalLeads) {
            $stageOrder = ['inquiry' => 0, 'qualified' => 1, 'proposal_sent' => 2, 'negotiating' => 3, 'won' => 4, 'lost' => 5];
            $currentOrder = $stageOrder[$stage] ?? 0;

            // Leads that reached this stage or beyond (excluding lost for funnel)
            $reachedStages = collect($stageOrder)->filter(fn ($o) => $o >= $currentOrder && $o < 5)->keys()->all();
            $reachedStages[] = 'won';
            $reached = Lead::whereIn('status', $reachedStages)->count();

            return [
                'stage' => $stage,
                'label' => ucwords(str_replace('_', ' ', $stage)),
                'current' => (int) ($stageCounts[$stage] ?? 0),
                'value' => (float) ($stageValues[$stage] ?? 0),
                'reached' => $reached,
                'conversion_from_total' => $totalLeads > 0 ? round(($reached / $totalLeads) * 100, 1) : 0,
            ];
        })->values()->all();

        // Average deal cycle (days from created to won)
        $wonLeadIds = Lead::where('status', 'won')->pluck('id');
        $avgCycle = 0;
        if ($wonLeadIds->isNotEmpty()) {
            $cycles = LeadActivity::whereIn('lead_id', $wonLeadIds)
                ->where('type', 'status_change')
                ->whereRaw("JSON_EXTRACT(metadata, '$.to') = 'won'")
                ->get()
                ->map(function ($activity) {
                    $lead = Lead::find($activity->lead_id);
                    return $lead ? $lead->created_at->diffInDays($activity->created_at) : null;
                })
                ->filter();

            $avgCycle = $cycles->isNotEmpty() ? round($cycles->avg()) : 0;
        }

        // Lead source ROI
        $sourceData = Lead::selectRaw("COALESCE(source, 'unknown') as source, COUNT(*) as total, SUM(CASE WHEN status = 'won' THEN 1 ELSE 0 END) as won, COALESCE(SUM(CASE WHEN status = 'won' THEN estimated_value ELSE 0 END), 0) as won_value")
            ->groupBy('source')
            ->get()
            ->map(fn ($row) => [
                'source' => ucwords(str_replace('_', ' ', $row->source)),
                'total' => $row->total,
                'won' => $row->won,
                'won_value' => (float) $row->won_value,
                'conversion_rate' => $row->total > 0 ? round(($row->won / $row->total) * 100, 1) : 0,
                'avg_deal_size' => $row->won > 0 ? round((float) $row->won_value / $row->won) : 0,
            ])
            ->sortByDesc('won_value')
            ->values()
            ->all();

        $totalWon = Lead::where('status', 'won')->count();
        $totalLost = Lead::where('status', 'lost')->count();
        $winRate = ($totalWon + $totalLost) > 0 ? round(($totalWon / ($totalWon + $totalLost)) * 100, 1) : 0;

        return response()->json([
            'funnel' => $funnelData,
            'source_roi' => $sourceData,
            'summary' => [
                'total_leads' => $totalLeads,
                'win_rate' => $winRate,
                'avg_deal_cycle' => $avgCycle,
                'pipeline_value' => (float) Lead::whereNotIn('status', ['won', 'lost'])->sum('estimated_value'),
            ],
        ]);
    }
}
