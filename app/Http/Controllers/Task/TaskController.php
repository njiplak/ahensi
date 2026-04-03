<?php

namespace App\Http\Controllers\Task;

use App\Contract\Task\TaskContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\TaskRequest;
use App\Models\Project;
use App\Models\ProjectActivity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TaskController extends Controller
{
    protected TaskContract $service;

    public function __construct(TaskContract $service)
    {
        $this->service = $service;
    }

    public function fetch($projectId): JsonResponse
    {
        Project::findOrFail($projectId);

        $data = $this->service->all(
            allowedFilters: ['name', 'status', 'priority', 'milestone_id'],
            allowedSorts: ['name', 'sort_order', 'status', 'priority', 'due_date', 'created_at'],
            withPaginate: true,
            relation: ['milestone', 'assignees', 'creator', 'timeEntries', 'subtasks', 'comments', 'projectStatus', 'blockedBy:id,name,status', 'blocking:id,name,status'],
            perPage: request()->get('per_page', 100),
            orderColumn: 'sort_order',
            orderPosition: 'asc',
            conditions: [['project_id', '=', $projectId]],
        );

        return response()->json($data);
    }

    public function store(TaskRequest $request, $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $payloads = $request->validated();
        $assigneeIds = $payloads['assignee_ids'] ?? [];
        unset($payloads['assignee_ids']);

        $payloads['project_id'] = $projectId;
        $payloads['created_by'] = auth()->id();

        if (isset($payloads['milestone_id'])) {
            $project->milestones()->where('id', $payloads['milestone_id'])->firstOrFail();
        }

        $data = $this->service->create($payloads);

        if ($data instanceof \Exception) {
            return response()->json(['message' => $data->getMessage()], 422);
        }

        if (!empty($assigneeIds)) {
            $data->assignees()->sync($assigneeIds);
            $data->load('assignees');
        }

        ProjectActivity::log($projectId, 'task_created', "Created task \"{$data->name}\"");

        return response()->json(['message' => 'Task created.', 'data' => $data->load(['milestone', 'assignees', 'creator'])], 201);
    }

    public function update(TaskRequest $request, $projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $task = $project->tasks()->where('id', $id)->firstOrFail();

        $payloads = $request->validated();
        $assigneeIds = $payloads['assignee_ids'] ?? null;
        unset($payloads['assignee_ids']);

        if (isset($payloads['milestone_id'])) {
            $project->milestones()->where('id', $payloads['milestone_id'])->firstOrFail();
        }

        if ($payloads['status'] === 'done' && $task->status !== 'done') {
            $payloads['completed_at'] = now();
        } elseif ($payloads['status'] !== 'done') {
            $payloads['completed_at'] = null;
        }

        $data = $this->service->update($id, $payloads);

        if ($data instanceof \Exception) {
            return response()->json(['message' => $data->getMessage()], 422);
        }

        if ($assigneeIds !== null) {
            $data->assignees()->sync($assigneeIds);
        }

        return response()->json(['message' => 'Task updated.', 'data' => $data->load(['milestone', 'assignees', 'creator'])]);
    }

    public function updateStatus(Request $request, $projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $project->tasks()->where('id', $id)->firstOrFail();

        $request->validate([
            'status' => ['required', 'string', 'in:todo,in_progress,in_review,done'],
        ]);

        $data = $this->service->updateStatus($id, $request->status);

        if ($data instanceof \Exception) {
            return response()->json(['message' => $data->getMessage()], 422);
        }

        ProjectActivity::log((int) $projectId, 'task_status', "Changed \"{$data->name}\" status to {$request->status}");

        return response()->json(['message' => 'Status updated.', 'data' => $data]);
    }

    public function reorder(Request $request, $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $request->validate([
            'tasks' => ['required', 'array'],
            'tasks.*.id' => ['required', 'exists:tasks,id'],
            'tasks.*.sort_order' => ['required', 'integer', 'min:0'],
            'tasks.*.status' => ['required', 'string', 'in:todo,in_progress,in_review,done'],
        ]);

        foreach ($request->tasks as $item) {
            $project->tasks()->where('id', $item['id'])->update([
                'sort_order' => $item['sort_order'],
                'status' => $item['status'],
                'completed_at' => $item['status'] === 'done' ? now() : null,
            ]);
        }

        return response()->json(['message' => 'Tasks reordered.']);
    }

    public function destroy($projectId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $project->tasks()->where('id', $id)->firstOrFail();

        $data = $this->service->destroy($id);

        if ($data instanceof \Exception) {
            return response()->json(['message' => $data->getMessage()], 422);
        }

        return response()->json(['message' => 'Task deleted.']);
    }

    public function destroy_bulk(Request $request, $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $validIds = $project->tasks()
            ->whereIn('id', $request->ids ?? [])
            ->pluck('id')
            ->all();

        $data = $this->service->bulkDeleteByIds($validIds);

        if ($data instanceof \Exception) {
            return response()->json(['message' => $data->getMessage()], 422);
        }

        return response()->json(['message' => 'Tasks deleted.']);
    }
}
