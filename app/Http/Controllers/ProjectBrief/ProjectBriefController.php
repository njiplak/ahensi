<?php

namespace App\Http\Controllers\ProjectBrief;

use App\Http\Controllers\Controller;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectBriefController extends Controller
{
    public function fetch($projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $brief = $project->brief;

        return response()->json([
            'data' => $brief ? [
                'id' => $brief->id,
                'objectives' => $brief->objectives,
                'target_audience' => $brief->target_audience,
                'brand_guidelines' => $brief->brand_guidelines,
                'reference_links' => $brief->reference_links,
                'notes' => $brief->notes,
            ] : null,
        ]);
    }

    public function save(Request $request, $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $request->validate([
            'objectives' => ['nullable', 'string', 'max:10000'],
            'target_audience' => ['nullable', 'string', 'max:10000'],
            'brand_guidelines' => ['nullable', 'string', 'max:10000'],
            'reference_links' => ['nullable', 'string', 'max:10000'],
            'notes' => ['nullable', 'string', 'max:10000'],
        ]);

        $brief = $project->brief()->updateOrCreate(
            ['project_id' => $projectId],
            $request->only(['objectives', 'target_audience', 'brand_guidelines', 'reference_links', 'notes']),
        );

        return response()->json(['message' => 'Brief saved.', 'data' => $brief]);
    }
}
