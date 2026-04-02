<?php

namespace App\Http\Controllers\ProjectActivity;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectActivity;
use Illuminate\Http\JsonResponse;

class ProjectActivityController extends Controller
{
    public function fetch($projectId): JsonResponse
    {
        Project::findOrFail($projectId);

        $activities = ProjectActivity::where('project_id', $projectId)
            ->with('user:id,name')
            ->orderByDesc('created_at')
            ->limit(100)
            ->get()
            ->map(fn (ProjectActivity $a) => [
                'id' => $a->id,
                'type' => $a->type,
                'description' => $a->description,
                'user_name' => $a->user?->name ?? 'System',
                'metadata' => $a->metadata,
                'created_at' => $a->created_at->toIso8601String(),
            ]);

        return response()->json(['items' => $activities]);
    }
}
