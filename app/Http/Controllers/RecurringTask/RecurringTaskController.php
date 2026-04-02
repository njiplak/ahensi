<?php

namespace App\Http\Controllers\RecurringTask;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\RecurringTaskSchedule;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RecurringTaskController extends Controller
{
    public function fetch($projectId): JsonResponse
    {
        Project::findOrFail($projectId);

        $schedules = RecurringTaskSchedule::where('project_id', $projectId)
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'name' => $s->name,
                'description' => $s->description,
                'priority' => $s->priority,
                'estimated_hours' => $s->estimated_hours ? (float) $s->estimated_hours : null,
                'frequency' => $s->frequency,
                'next_run_at' => $s->next_run_at->toDateString(),
                'last_generated_at' => $s->last_generated_at?->toDateString(),
                'generated_count' => $s->generated_count,
                'is_active' => $s->is_active,
            ]);

        return response()->json(['items' => $schedules]);
    }

    public function store(Request $request, $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'priority' => ['required', 'string', 'in:low,medium,high,urgent'],
            'estimated_hours' => ['nullable', 'numeric', 'min:0'],
            'frequency' => ['required', 'string', 'in:daily,weekly,biweekly,monthly,quarterly'],
            'next_run_at' => ['required', 'date', 'after_or_equal:today'],
        ]);

        $schedule = RecurringTaskSchedule::create([
            'project_id' => $projectId,
            'name' => $request->name,
            'description' => $request->description,
            'priority' => $request->priority,
            'estimated_hours' => $request->estimated_hours,
            'frequency' => $request->frequency,
            'next_run_at' => $request->next_run_at,
            'created_by' => auth()->id(),
        ]);

        return response()->json(['message' => 'Recurring task schedule created.', 'data' => $schedule], 201);
    }

    public function update(Request $request, $projectId, $id): JsonResponse
    {
        Project::findOrFail($projectId);
        $schedule = RecurringTaskSchedule::where('project_id', $projectId)->where('id', $id)->firstOrFail();

        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'priority' => ['required', 'string', 'in:low,medium,high,urgent'],
            'estimated_hours' => ['nullable', 'numeric', 'min:0'],
            'frequency' => ['required', 'string', 'in:daily,weekly,biweekly,monthly,quarterly'],
            'next_run_at' => ['required', 'date'],
            'is_active' => ['required', 'boolean'],
        ]);

        $schedule->update($request->only([
            'name', 'description', 'priority', 'estimated_hours', 'frequency', 'next_run_at', 'is_active',
        ]));

        return response()->json(['message' => 'Schedule updated.', 'data' => $schedule]);
    }

    public function destroy($projectId, $id): JsonResponse
    {
        Project::findOrFail($projectId);
        RecurringTaskSchedule::where('project_id', $projectId)->where('id', $id)->firstOrFail()->delete();

        return response()->json(['message' => 'Schedule deleted.']);
    }
}
