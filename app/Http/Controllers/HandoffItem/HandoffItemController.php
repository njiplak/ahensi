<?php

namespace App\Http\Controllers\HandoffItem;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HandoffItemController extends Controller
{
    public function fetch($projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        return response()->json(['items' => $project->handoffItems]);
    }

    public function store(Request $request, $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $request->validate([
            'category' => ['required', 'string', 'in:credential,asset,guide,general'],
            'name' => ['required', 'string', 'max:255'],
            'value' => ['nullable', 'string', 'max:5000'],
        ]);

        $maxOrder = $project->handoffItems()->max('sort_order') ?? -1;

        $item = $project->handoffItems()->create([
            'category' => $request->category,
            'name' => $request->name,
            'value' => $request->value,
            'sort_order' => $maxOrder + 1,
        ]);

        return response()->json(['message' => 'Item added.', 'data' => $item], 201);
    }

    public function update(Request $request, $projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $item = $project->handoffItems()->where('id', $id)->firstOrFail();

        $request->validate([
            'category' => ['required', 'string', 'in:credential,asset,guide,general'],
            'name' => ['required', 'string', 'max:255'],
            'value' => ['nullable', 'string', 'max:5000'],
        ]);

        $item->update($request->only(['category', 'name', 'value']));

        return response()->json(['message' => 'Item updated.', 'data' => $item]);
    }

    public function toggle($projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $item = $project->handoffItems()->where('id', $id)->firstOrFail();

        $item->update(['is_completed' => !$item->is_completed]);

        return response()->json(['message' => 'Item toggled.', 'data' => $item]);
    }

    public function destroy($projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $item = $project->handoffItems()->where('id', $id)->firstOrFail();

        $item->delete();

        return response()->json(['message' => 'Item deleted.']);
    }
}
