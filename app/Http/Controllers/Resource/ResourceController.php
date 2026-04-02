<?php

namespace App\Http\Controllers\Resource;

use App\Http\Controllers\Controller;
use App\Models\ProjectMember;
use App\Models\TimeEntry;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ResourceController extends Controller
{
    public function index()
    {
        return Inertia::render('resource/index');
    }

    public function fetch(Request $request): JsonResponse
    {
        $period = $request->get('period', 'week');

        if ($period === 'month') {
            $periodStart = Carbon::now()->startOfMonth()->toDateString();
            $periodEnd = Carbon::now()->endOfMonth()->toDateString();
        } else {
            $periodStart = Carbon::now()->startOfWeek()->toDateString();
            $periodEnd = Carbon::now()->endOfWeek()->toDateString();
        }

        $users = User::where('status', 'active')
            ->select('id', 'name', 'email', 'job_title', 'department', 'capacity_hours_per_week')
            ->orderBy('name')
            ->get();

        $userIds = $users->pluck('id')->all();

        // Sum of planned_hours_per_week per user across active projects
        $allocations = ProjectMember::join('projects', 'projects.id', '=', 'project_members.project_id')
            ->where('projects.status', 'active')
            ->whereIn('project_members.user_id', $userIds)
            ->selectRaw('project_members.user_id, COALESCE(SUM(project_members.planned_hours_per_week), 0) as total_planned')
            ->groupBy('project_members.user_id')
            ->pluck('total_planned', 'user_id');

        // Actual hours in the selected period
        $actualHours = TimeEntry::whereIn('user_id', $userIds)
            ->whereBetween('date', [$periodStart, $periodEnd])
            ->selectRaw('user_id, COALESCE(SUM(duration_minutes), 0) as total_minutes')
            ->groupBy('user_id')
            ->pluck('total_minutes', 'user_id');

        // Per-user per-project breakdown (active projects only)
        $projectBreakdowns = ProjectMember::join('projects', 'projects.id', '=', 'project_members.project_id')
            ->where('projects.status', 'active')
            ->whereIn('project_members.user_id', $userIds)
            ->select(
                'project_members.user_id',
                'project_members.project_id',
                'projects.name as project_name',
                'projects.code as project_code',
                'project_members.role',
                'project_members.planned_hours_per_week',
            )
            ->get();

        // Actual hours per user per project in the period
        $projectActualHours = TimeEntry::whereIn('user_id', $userIds)
            ->whereBetween('date', [$periodStart, $periodEnd])
            ->selectRaw('user_id, project_id, COALESCE(SUM(duration_minutes), 0) as total_minutes')
            ->groupBy('user_id', 'project_id')
            ->get()
            ->groupBy('user_id')
            ->map(fn ($entries) => $entries->pluck('total_minutes', 'project_id'));

        $data = $users->map(function (User $user) use ($allocations, $actualHours, $projectBreakdowns, $projectActualHours) {
            $capacity = $user->capacity_hours_per_week;
            $totalAllocated = (float) ($allocations[$user->id] ?? 0);
            $actual = round(($actualHours[$user->id] ?? 0) / 60, 1);
            $available = round($capacity - $totalAllocated, 1);

            $userProjectActuals = $projectActualHours[$user->id] ?? collect();

            $projects = $projectBreakdowns
                ->where('user_id', $user->id)
                ->map(function ($row) use ($userProjectActuals) {
                    return [
                        'project_id' => $row->project_id,
                        'project_name' => $row->project_name,
                        'project_code' => $row->project_code,
                        'role' => $row->role,
                        'planned_hours_per_week' => (float) ($row->planned_hours_per_week ?? 0),
                        'actual_hours' => round(($userProjectActuals[$row->project_id] ?? 0) / 60, 1),
                    ];
                })
                ->values();

            return [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'job_title' => $user->job_title,
                'department' => $user->department,
                'capacity_hours_per_week' => $capacity,
                'total_allocated_hours' => $totalAllocated,
                'actual_hours' => $actual,
                'available_hours' => $available,
                'utilization_percentage' => $capacity > 0 ? round(($actual / $capacity) * 100) : 0,
                'projects' => $projects,
            ];
        });

        return response()->json(['data' => $data]);
    }
}
