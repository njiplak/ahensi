<?php

namespace App\Http\Controllers\ProjectMember;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProjectMemberRequest;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\TimeEntry;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;

class ProjectMemberController extends Controller
{
    public function fetch($projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $members = ProjectMember::where('project_id', $projectId)
            ->with('user:id,name,email,job_title,department,capacity_hours_per_week')
            ->get();

        $weekStart = Carbon::now()->startOfWeek()->toDateString();
        $weekEnd = Carbon::now()->endOfWeek()->toDateString();

        $userIds = $members->pluck('user_id')->all();

        $weeklyHours = TimeEntry::where('project_id', $projectId)
            ->whereIn('user_id', $userIds)
            ->whereBetween('date', [$weekStart, $weekEnd])
            ->selectRaw('user_id, COALESCE(SUM(duration_minutes), 0) as total_minutes')
            ->groupBy('user_id')
            ->pluck('total_minutes', 'user_id');

        $totalHours = TimeEntry::where('project_id', $projectId)
            ->whereIn('user_id', $userIds)
            ->selectRaw('user_id, COALESCE(SUM(duration_minutes), 0) as total_minutes')
            ->groupBy('user_id')
            ->pluck('total_minutes', 'user_id');

        $data = $members->map(function (ProjectMember $member) use ($weeklyHours, $totalHours) {
            return [
                'id' => $member->id,
                'project_id' => $member->project_id,
                'user_id' => $member->user_id,
                'role' => $member->role,
                'hourly_rate' => $member->hourly_rate,
                'planned_hours_per_week' => $member->planned_hours_per_week,
                'joined_at' => $member->joined_at?->toDateString(),
                'user' => $member->user ? [
                    'id' => $member->user->id,
                    'name' => $member->user->name,
                    'email' => $member->user->email,
                    'job_title' => $member->user->job_title,
                    'department' => $member->user->department,
                    'capacity_hours_per_week' => $member->user->capacity_hours_per_week,
                ] : null,
                'actual_hours_this_week' => round(($weeklyHours[$member->user_id] ?? 0) / 60, 1),
                'actual_hours_total' => round(($totalHours[$member->user_id] ?? 0) / 60, 1),
            ];
        });

        return response()->json(['data' => $data]);
    }

    public function capacityCheck($projectId, $userId): JsonResponse
    {
        Project::findOrFail($projectId);
        $user = User::findOrFail($userId);

        $capacity = (float) ($user->capacity_hours_per_week ?? 40);

        $allocated = (float) ProjectMember::where('user_id', $userId)
            ->whereHas('project', fn ($q) => $q->whereIn('status', ['active', 'on_hold']))
            ->sum('planned_hours_per_week');

        $available = $capacity - $allocated;

        return response()->json([
            'user_id' => (int) $userId,
            'capacity' => $capacity,
            'allocated' => $allocated,
            'available' => $available,
            'status' => $available <= 0 ? 'overbooked' : ($available <= $capacity * 0.2 ? 'near_capacity' : 'available'),
        ]);
    }

    public function store(ProjectMemberRequest $request, $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $exists = ProjectMember::where('project_id', $projectId)
            ->where('user_id', $request->user_id)
            ->exists();

        if ($exists) {
            return response()->json(['message' => 'This member is already assigned to the project.'], 422);
        }

        $member = ProjectMember::create([
            'project_id' => $projectId,
            'user_id' => $request->user_id,
            'role' => $request->role,
            'hourly_rate' => $request->hourly_rate,
            'planned_hours_per_week' => $request->planned_hours_per_week,
            'joined_at' => now()->toDateString(),
        ]);

        $member->load('user:id,name,email,job_title,department,capacity_hours_per_week');

        // Check capacity after assignment
        $warning = null;
        if ($request->planned_hours_per_week && $member->user) {
            $capacity = (float) ($member->user->capacity_hours_per_week ?? 40);
            $totalAllocated = (float) ProjectMember::where('user_id', $request->user_id)
                ->whereHas('project', fn ($q) => $q->whereIn('status', ['active', 'on_hold']))
                ->sum('planned_hours_per_week');

            if ($totalAllocated > $capacity) {
                $warning = "{$member->user->name} is now overbooked ({$totalAllocated}h allocated vs {$capacity}h capacity).";
            } elseif ($totalAllocated > $capacity * 0.8) {
                $warning = "{$member->user->name} is near capacity ({$totalAllocated}h/{$capacity}h).";
            }
        }

        return response()->json([
            'message' => 'Member added.',
            'data' => $member,
            'warning' => $warning,
        ], 201);
    }

    public function update(ProjectMemberRequest $request, $projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $member = ProjectMember::where('project_id', $projectId)
            ->where('id', $id)
            ->firstOrFail();

        $member->update($request->only(['role', 'hourly_rate', 'planned_hours_per_week']));

        $member->load('user:id,name,email,job_title,department,capacity_hours_per_week');

        return response()->json(['message' => 'Member updated.', 'data' => $member]);
    }

    public function destroy($projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $member = ProjectMember::where('project_id', $projectId)
            ->where('id', $id)
            ->firstOrFail();

        $member->delete();

        return response()->json(['message' => 'Member removed.']);
    }
}
