<?php

namespace App\Http\Controllers\Deployment;

use App\Http\Controllers\Controller;
use App\Models\Deployment;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DeploymentController extends Controller
{
    public function fetch($projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $deployments = $project->deployments()
            ->with('checklistItems')
            ->orderBy('environment')
            ->get();

        return response()->json(['items' => $deployments]);
    }

    public function store(Request $request, $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $request->validate([
            'environment' => ['required', 'string', 'in:staging,production'],
            'url' => ['nullable', 'url', 'max:500'],
            'status' => ['required', 'string', 'in:pending,deployed,verified,failed'],
            'deployed_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $deployment = $project->deployments()->create($request->only([
            'environment', 'url', 'status', 'deployed_at', 'notes',
        ]));

        $deployment->load('checklistItems');

        return response()->json(['message' => 'Deployment created.', 'data' => $deployment], 201);
    }

    public function update(Request $request, $projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $deployment = $project->deployments()->where('id', $id)->firstOrFail();

        $request->validate([
            'environment' => ['required', 'string', 'in:staging,production'],
            'url' => ['nullable', 'url', 'max:500'],
            'status' => ['required', 'string', 'in:pending,deployed,verified,failed'],
            'deployed_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $deployment->update($request->only([
            'environment', 'url', 'status', 'deployed_at', 'notes',
        ]));

        $deployment->load('checklistItems');

        return response()->json(['message' => 'Deployment updated.', 'data' => $deployment]);
    }

    public function destroy($projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $deployment = $project->deployments()->where('id', $id)->firstOrFail();

        $deployment->delete();

        return response()->json(['message' => 'Deployment deleted.']);
    }

    public function storeChecklistItem(Request $request, $projectId, $deploymentId): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $deployment = $project->deployments()->where('id', $deploymentId)->firstOrFail();

        $request->validate([
            'name' => ['required', 'string', 'max:255'],
        ]);

        $maxOrder = $deployment->checklistItems()->max('sort_order') ?? -1;

        $item = $deployment->checklistItems()->create([
            'name' => $request->name,
            'sort_order' => $maxOrder + 1,
        ]);

        return response()->json(['message' => 'Checklist item added.', 'data' => $item], 201);
    }

    public function toggleChecklistItem($projectId, $deploymentId, $itemId): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $deployment = $project->deployments()->where('id', $deploymentId)->firstOrFail();
        $item = $deployment->checklistItems()->where('id', $itemId)->firstOrFail();

        $item->update(['is_completed' => !$item->is_completed]);

        return response()->json(['message' => 'Item toggled.', 'data' => $item]);
    }

    public function destroyChecklistItem($projectId, $deploymentId, $itemId): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $deployment = $project->deployments()->where('id', $deploymentId)->firstOrFail();
        $item = $deployment->checklistItems()->where('id', $itemId)->firstOrFail();

        $item->delete();

        return response()->json(['message' => 'Checklist item deleted.']);
    }
}
