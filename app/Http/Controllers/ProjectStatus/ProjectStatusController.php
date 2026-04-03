<?php

namespace App\Http\Controllers\ProjectStatus;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectStatusController extends Controller
{
    public function fetch($projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $statuses = $project->statuses()->orderBy('position')->get();

        return response()->json(['data' => $statuses]);
    }

    public function store(Request $request, $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:50'],
            'color' => ['required', 'string', 'max:7'],
            'group' => ['required', 'string', 'in:not_started,active,done'],
            'is_default' => ['boolean'],
        ]);

        $maxPosition = $project->statuses()->max('position') ?? -1;
        $validated['position'] = $maxPosition + 1;
        $validated['project_id'] = $project->id;

        if (!empty($validated['is_default'])) {
            $project->statuses()->update(['is_default' => false]);
        }

        $status = ProjectStatus::create($validated);

        return response()->json(['message' => 'Status created.', 'data' => $status], 201);
    }

    public function update(Request $request, $projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $status = $project->statuses()->where('id', $id)->firstOrFail();

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:50'],
            'color' => ['sometimes', 'string', 'max:7'],
            'group' => ['sometimes', 'string', 'in:not_started,active,done'],
            'is_default' => ['boolean'],
        ]);

        if (!empty($validated['is_default'])) {
            $project->statuses()->where('id', '!=', $id)->update(['is_default' => false]);
        }

        $status->update($validated);

        return response()->json(['message' => 'Status updated.', 'data' => $status->fresh()]);
    }

    public function reorder(Request $request, $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $request->validate([
            'statuses' => ['required', 'array'],
            'statuses.*.id' => ['required', 'exists:project_statuses,id'],
            'statuses.*.position' => ['required', 'integer', 'min:0'],
        ]);

        foreach ($request->statuses as $item) {
            $project->statuses()->where('id', $item['id'])->update([
                'position' => $item['position'],
            ]);
        }

        return response()->json(['message' => 'Statuses reordered.']);
    }

    public function destroy($projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $status = $project->statuses()->where('id', $id)->firstOrFail();

        $taskCount = $status->tasks()->count();
        if ($taskCount > 0) {
            return response()->json([
                'message' => "Cannot delete status with {$taskCount} task(s). Move them first.",
            ], 422);
        }

        $status->delete();

        return response()->json(['message' => 'Status deleted.']);
    }

    public function seed($projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        if ($project->statuses()->exists()) {
            return response()->json(['message' => 'Statuses already exist.'], 422);
        }

        $defaults = [
            ['name' => 'To Do', 'color' => '#6b7280', 'group' => 'not_started', 'position' => 0, 'is_default' => true],
            ['name' => 'In Progress', 'color' => '#3b82f6', 'group' => 'active', 'position' => 1, 'is_default' => false],
            ['name' => 'In Review', 'color' => '#eab308', 'group' => 'active', 'position' => 2, 'is_default' => false],
            ['name' => 'Done', 'color' => '#22c55e', 'group' => 'done', 'position' => 3, 'is_default' => false],
        ];

        foreach ($defaults as $status) {
            $project->statuses()->create($status);
        }

        return response()->json([
            'message' => 'Default statuses created.',
            'data' => $project->statuses()->orderBy('position')->get(),
        ], 201);
    }
}
