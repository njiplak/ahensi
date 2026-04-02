<?php

namespace App\Http\Controllers\Workload;

use App\Http\Controllers\Controller;
use App\Models\Task;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Inertia\Inertia;

class WorkloadController extends Controller
{
    public function index()
    {
        return Inertia::render('workload/index');
    }

    public function fetch(): JsonResponse
    {
        $members = User::where('status', 'active')
            ->select('id', 'name', 'email', 'job_title', 'department', 'capacity_hours_per_week')
            ->orderBy('name')
            ->get();

        $memberIds = $members->pluck('id')->all();

        // Active tasks per user (not done) grouped by user
        $taskCounts = Task::whereIn('status', ['todo', 'in_progress', 'in_review'])
            ->whereHas('assignees', fn ($q) => $q->whereIn('users.id', $memberIds))
            ->with(['assignees:users.id', 'project:id,name,code'])
            ->get();

        // Group tasks by assignee
        $tasksByUser = [];
        foreach ($taskCounts as $task) {
            foreach ($task->assignees as $assignee) {
                $tasksByUser[$assignee->id][] = $task;
            }
        }

        $data = $members->map(function (User $member) use ($tasksByUser) {
            $tasks = $tasksByUser[$member->id] ?? [];
            $totalTasks = count($tasks);
            $estimatedHours = collect($tasks)->sum('estimated_hours') ?? 0;

            // Group tasks by project
            $byProject = collect($tasks)->groupBy('project_id')->map(function ($projectTasks) {
                $first = $projectTasks->first();
                return [
                    'project_name' => $first->project?->name ?? '-',
                    'project_code' => $first->project?->code ?? '-',
                    'task_count' => $projectTasks->count(),
                    'estimated_hours' => round($projectTasks->sum('estimated_hours'), 1),
                ];
            })->values();

            // Group tasks by status
            $byStatus = collect($tasks)->groupBy('status')->map(fn ($g, $status) => [
                'status' => $status,
                'count' => $g->count(),
            ])->values();

            return [
                'id' => $member->id,
                'name' => $member->name,
                'job_title' => $member->job_title,
                'department' => $member->department,
                'capacity' => (float) ($member->capacity_hours_per_week ?? 40),
                'total_tasks' => $totalTasks,
                'estimated_hours' => round((float) $estimatedHours, 1),
                'by_project' => $byProject,
                'by_status' => $byStatus,
            ];
        })->filter(fn ($m) => $m['total_tasks'] > 0)->values();

        $totalTasks = $data->sum('total_tasks');
        $totalHours = $data->sum('estimated_hours');

        return response()->json([
            'members' => $data,
            'summary' => [
                'total_members' => $data->count(),
                'total_tasks' => $totalTasks,
                'total_estimated_hours' => round($totalHours, 1),
            ],
        ]);
    }
}
