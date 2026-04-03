<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\Task;
use App\Models\TimeEntry;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;

class OperationalDashboardController extends Controller
{
    public function index()
    {
        return Inertia::render('ops-dashboard/index');
    }

    public function data(): JsonResponse
    {
        $now = Carbon::now();
        $weekStart = $now->copy()->startOfWeek();
        $weekEnd = $now->copy()->endOfWeek();
        $monthStart = $now->copy()->startOfMonth();
        $monthEnd = $now->copy()->endOfMonth();

        // ── Project Health ──
        $projects = Project::with('client:id,name')
            ->whereIn('status', ['active', 'on_hold'])
            ->get();

        $projectHealth = $projects->map(function (Project $project) use ($now) {
            $totalTasks = $project->tasks()->count();
            $doneTasks = $project->tasks()->where('status', 'done')->count();
            $overdueTasks = $project->tasks()
                ->where('status', '!=', 'done')
                ->whereNotNull('due_date')
                ->where('due_date', '<', $now->toDateString())
                ->count();
            $blockedTasks = $project->tasks()->where('status', 'blocked')->count();

            $progress = $totalTasks > 0 ? round(($doneTasks / $totalTasks) * 100) : 0;

            $isOverdue = $project->due_date && Carbon::parse($project->due_date)->lt($now) && $project->status !== 'completed';

            $totalEstimated = $project->tasks()->sum('estimated_hours') ?? 0;
            $totalTracked = $project->timeEntries()->sum('duration_minutes') / 60;

            return [
                'id' => $project->id,
                'name' => $project->name,
                'code' => $project->code,
                'client_name' => $project->client?->name ?? '-',
                'status' => $project->status,
                'priority' => $project->priority,
                'due_date' => $project->due_date?->toDateString(),
                'is_overdue' => $isOverdue,
                'total_tasks' => $totalTasks,
                'done_tasks' => $doneTasks,
                'overdue_tasks' => $overdueTasks,
                'blocked_tasks' => $blockedTasks,
                'progress' => $progress,
                'estimated_hours' => round((float) $totalEstimated, 1),
                'tracked_hours' => round($totalTracked, 1),
                'budget_amount' => (float) $project->budget_amount,
            ];
        })->sortByDesc('overdue_tasks')->values();

        // ── Overdue Tasks ──
        $overdueTasks = Task::with(['project:id,name,code', 'assignees:users.id,users.name'])
            ->where('status', '!=', 'done')
            ->whereNotNull('due_date')
            ->where('due_date', '<', $now->toDateString())
            ->orderBy('due_date')
            ->limit(20)
            ->get()
            ->map(fn (Task $t) => [
                'id' => $t->id,
                'name' => $t->name,
                'status' => $t->status,
                'priority' => $t->priority,
                'due_date' => $t->due_date?->toDateString(),
                'days_overdue' => $t->due_date ? $t->due_date->diffInDays($now) : 0,
                'project' => $t->project ? ['id' => $t->project->id, 'name' => $t->project->name, 'code' => $t->project->code] : null,
                'assignees' => $t->assignees->map(fn ($a) => ['id' => $a->id, 'name' => $a->name]),
            ]);

        // ── Team Utilization (this week) ──
        $activeMembers = User::where('status', 'active')
            ->select('id', 'name', 'job_title', 'capacity_hours_per_week')
            ->orderBy('name')
            ->get();

        $weekTimeEntries = TimeEntry::whereBetween('date', [$weekStart->toDateString(), $weekEnd->toDateString()])
            ->select('user_id')
            ->selectRaw('SUM(duration_minutes) as total_minutes')
            ->selectRaw('SUM(CASE WHEN is_billable = 1 THEN duration_minutes ELSE 0 END) as billable_minutes')
            ->groupBy('user_id')
            ->get()
            ->keyBy('user_id');

        $utilization = $activeMembers->map(function (User $member) use ($weekTimeEntries) {
            $entry = $weekTimeEntries->get($member->id);
            $totalMinutes = $entry?->total_minutes ?? 0;
            $billableMinutes = $entry?->billable_minutes ?? 0;
            $capacityMinutes = ($member->capacity_hours_per_week ?? 40) * 60;

            return [
                'id' => $member->id,
                'name' => $member->name,
                'job_title' => $member->job_title,
                'capacity_hours' => round($capacityMinutes / 60, 1),
                'tracked_hours' => round($totalMinutes / 60, 1),
                'billable_hours' => round($billableMinutes / 60, 1),
                'utilization_pct' => $capacityMinutes > 0 ? round(($totalMinutes / $capacityMinutes) * 100) : 0,
                'billable_pct' => $totalMinutes > 0 ? round(($billableMinutes / $totalMinutes) * 100) : 0,
            ];
        })->values();

        // ── Billable Hours Summary ──
        $weekBillable = TimeEntry::whereBetween('date', [$weekStart->toDateString(), $weekEnd->toDateString()])
            ->where('is_billable', true)
            ->sum('duration_minutes');

        $monthBillable = TimeEntry::whereBetween('date', [$monthStart->toDateString(), $monthEnd->toDateString()])
            ->where('is_billable', true)
            ->sum('duration_minutes');

        $monthTotal = TimeEntry::whereBetween('date', [$monthStart->toDateString(), $monthEnd->toDateString()])
            ->sum('duration_minutes');

        // ── Task Status Distribution ──
        $taskDistribution = Task::whereHas('project', fn ($q) => $q->where('status', 'active'))
            ->selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->get()
            ->map(fn ($row) => [
                'status' => $row->status,
                'count' => $row->count,
            ]);

        // ── Summary Stats ──
        $activeProjectCount = Project::where('status', 'active')->count();
        $onHoldProjectCount = Project::where('status', 'on_hold')->count();
        $totalActiveTasks = Task::whereHas('project', fn ($q) => $q->where('status', 'active'))
            ->where('status', '!=', 'done')
            ->count();
        $totalOverdueTasks = $overdueTasks->count();
        $completedThisWeek = Task::where('status', 'done')
            ->whereBetween('completed_at', [$weekStart, $weekEnd])
            ->count();

        return response()->json([
            'summary' => [
                'active_projects' => $activeProjectCount,
                'on_hold_projects' => $onHoldProjectCount,
                'active_tasks' => $totalActiveTasks,
                'overdue_tasks' => $totalOverdueTasks,
                'completed_this_week' => $completedThisWeek,
                'billable_hours_week' => round($weekBillable / 60, 1),
                'billable_hours_month' => round($monthBillable / 60, 1),
                'total_hours_month' => round($monthTotal / 60, 1),
                'billable_ratio' => $monthTotal > 0 ? round(($monthBillable / $monthTotal) * 100) : 0,
            ],
            'project_health' => $projectHealth,
            'overdue_tasks' => $overdueTasks,
            'utilization' => $utilization,
            'task_distribution' => $taskDistribution,
        ]);
    }
}
