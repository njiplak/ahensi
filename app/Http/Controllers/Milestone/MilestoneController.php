<?php

namespace App\Http\Controllers\Milestone;

use App\Contract\Milestone\MilestoneContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\MilestoneRequest;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MilestoneController extends Controller
{
    protected MilestoneContract $service;

    public function __construct(MilestoneContract $service)
    {
        $this->service = $service;
    }

    public function fetch($projectId)
    {
        Project::findOrFail($projectId);

        $data = $this->service->all(
            allowedFilters: ['name', 'status'],
            allowedSorts: ['name', 'sort_order', 'status', 'due_date', 'created_at'],
            withPaginate: true,
            perPage: request()->get('per_page', 10),
            orderColumn: 'sort_order',
            orderPosition: 'asc',
            conditions: [['project_id', '=', $projectId]],
        );
        return response()->json($data);
    }

    public function store(MilestoneRequest $request, $projectId): JsonResponse
    {
        Project::findOrFail($projectId);

        $payloads = $request->validated();
        $payloads['project_id'] = $projectId;
        $data = $this->service->create($payloads);

        if ($data instanceof \Exception) {
            return response()->json(['message' => $data->getMessage()], 422);
        }

        return response()->json(['message' => 'Milestone created.', 'data' => $data], 201);
    }

    public function update(MilestoneRequest $request, $projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $milestone = $project->milestones()->where('id', $id)->firstOrFail();

        $data = $this->service->update($id, $request->validated());

        if ($data instanceof \Exception) {
            return response()->json(['message' => $data->getMessage()], 422);
        }

        return response()->json(['message' => 'Milestone updated.', 'data' => $data]);
    }

    public function submitReview($projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $milestone = $project->milestones()->where('id', $id)->firstOrFail();

        if (!in_array($milestone->status, ['in_progress', 'revision_requested'])) {
            return response()->json(['message' => 'Milestone must be in progress or revision requested to submit for review.'], 422);
        }

        $milestone->update(['status' => 'in_review']);

        return response()->json(['message' => 'Milestone submitted for review.', 'data' => $milestone]);
    }

    public function destroy($projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $project->milestones()->where('id', $id)->firstOrFail();

        $data = $this->service->destroy($id);

        if ($data instanceof \Exception) {
            return response()->json(['message' => $data->getMessage()], 422);
        }

        return response()->json(['message' => 'Milestone deleted.']);
    }

    public function destroy_bulk(Request $request, $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $validIds = $project->milestones()
            ->whereIn('id', $request->ids ?? [])
            ->pluck('id')
            ->all();

        $data = $this->service->bulkDeleteByIds($validIds);

        if ($data instanceof \Exception) {
            return response()->json(['message' => $data->getMessage()], 422);
        }

        return response()->json(['message' => 'Milestones deleted.']);
    }
}
