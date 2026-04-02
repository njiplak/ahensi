<?php

namespace App\Http\Controllers\Subtask;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SubtaskController extends Controller
{
    public function fetch($projectId, $taskId): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $task = $project->tasks()->where('id', $taskId)->firstOrFail();

        return response()->json(['items' => $task->subtasks]);
    }

    public function store(Request $request, $projectId, $taskId): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $task = $project->tasks()->where('id', $taskId)->firstOrFail();

        $request->validate([
            'name' => ['required', 'string', 'max:255'],
        ]);

        $maxOrder = $task->subtasks()->max('sort_order') ?? -1;

        $subtask = $task->subtasks()->create([
            'name' => $request->name,
            'sort_order' => $maxOrder + 1,
        ]);

        return response()->json(['message' => 'Subtask added.', 'data' => $subtask], 201);
    }

    public function toggle($projectId, $taskId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $task = $project->tasks()->where('id', $taskId)->firstOrFail();
        $subtask = $task->subtasks()->where('id', $id)->firstOrFail();

        $subtask->update(['is_completed' => !$subtask->is_completed]);

        return response()->json(['message' => 'Subtask toggled.', 'data' => $subtask]);
    }

    public function update(Request $request, $projectId, $taskId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $task = $project->tasks()->where('id', $taskId)->firstOrFail();
        $subtask = $task->subtasks()->where('id', $id)->firstOrFail();

        $request->validate([
            'name' => ['required', 'string', 'max:255'],
        ]);

        $subtask->update(['name' => $request->name]);

        return response()->json(['message' => 'Subtask updated.', 'data' => $subtask]);
    }

    public function destroy($projectId, $taskId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $task = $project->tasks()->where('id', $taskId)->firstOrFail();
        $subtask = $task->subtasks()->where('id', $id)->firstOrFail();

        $subtask->delete();

        return response()->json(['message' => 'Subtask deleted.']);
    }
}
