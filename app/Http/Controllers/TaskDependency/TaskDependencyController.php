<?php

namespace App\Http\Controllers\TaskDependency;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectActivity;
use App\Models\TaskDependency;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TaskDependencyController extends Controller
{
    public function fetch($projectId, $taskId): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $task = $project->tasks()->where('id', $taskId)->firstOrFail();

        $blockedBy = $task->blockedBy()->select('tasks.id', 'tasks.name', 'tasks.status')->get();
        $blocking = $task->blocking()->select('tasks.id', 'tasks.name', 'tasks.status')->get();

        return response()->json([
            'blocked_by' => $blockedBy,
            'blocking' => $blocking,
        ]);
    }

    public function store(Request $request, $projectId, $taskId): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $task = $project->tasks()->where('id', $taskId)->firstOrFail();

        $validated = $request->validate([
            'dependency_id' => ['required', 'exists:tasks,id', 'different:task_id'],
            'type' => ['required', 'string', 'in:blocking,waiting_on'],
        ]);

        $dependencyTask = $project->tasks()->where('id', $validated['dependency_id'])->firstOrFail();

        if ($task->id === (int) $validated['dependency_id']) {
            return response()->json(['message' => 'A task cannot depend on itself.'], 422);
        }

        $exists = TaskDependency::where('task_id', $task->id)
            ->where('dependency_id', $validated['dependency_id'])
            ->exists();

        if ($exists) {
            return response()->json(['message' => 'This dependency already exists.'], 422);
        }

        $dependency = TaskDependency::create([
            'task_id' => $task->id,
            'dependency_id' => $validated['dependency_id'],
            'type' => $validated['type'],
        ]);

        ProjectActivity::log(
            (int) $projectId,
            'dependency_added',
            "\"{$task->name}\" is now {$validated['type']} \"{$dependencyTask->name}\""
        );

        return response()->json(['message' => 'Dependency added.', 'data' => $dependency], 201);
    }

    public function destroy($projectId, $taskId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $project->tasks()->where('id', $taskId)->firstOrFail();

        $dependency = TaskDependency::where('id', $id)
            ->where(function ($q) use ($taskId) {
                $q->where('task_id', $taskId)->orWhere('dependency_id', $taskId);
            })
            ->firstOrFail();

        $dependency->delete();

        return response()->json(['message' => 'Dependency removed.']);
    }
}
