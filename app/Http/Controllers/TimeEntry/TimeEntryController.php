<?php

namespace App\Http\Controllers\TimeEntry;

use App\Contract\TimeEntry\TimeEntryContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\TimeEntryRequest;
use App\Models\Project;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class TimeEntryController extends Controller
{
    protected TimeEntryContract $service;

    public function __construct(TimeEntryContract $service)
    {
        $this->service = $service;
    }

    public function fetch($projectId, $taskId): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $project->tasks()->where('id', $taskId)->firstOrFail();

        $data = $this->service->all(
            allowedFilters: ['is_billable', 'user_id', 'date'],
            allowedSorts: ['date', 'duration_minutes', 'created_at'],
            withPaginate: true,
            relation: ['task', 'user'],
            perPage: request()->get('per_page', 50),
            orderColumn: 'created_at',
            orderPosition: 'desc',
            conditions: [['task_id', '=', $taskId]],
        );

        return response()->json($data);
    }

    public function store(TimeEntryRequest $request, $projectId, $taskId): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $project->tasks()->where('id', $taskId)->firstOrFail();

        $payloads = $request->validated();
        $payloads['task_id'] = $taskId;
        $payloads['project_id'] = $projectId;
        $payloads['user_id'] = auth()->id();

        $data = $this->service->create($payloads);

        if ($data instanceof \Exception) {
            return response()->json(['message' => $data->getMessage()], 422);
        }

        return response()->json(['message' => 'Time entry created.', 'data' => $data->load(['task', 'user'])], 201);
    }

    public function update(TimeEntryRequest $request, $projectId, $taskId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $task = $project->tasks()->where('id', $taskId)->firstOrFail();
        $task->timeEntries()->where('id', $id)->firstOrFail();

        $data = $this->service->update($id, $request->validated());

        if ($data instanceof \Exception) {
            return response()->json(['message' => $data->getMessage()], 422);
        }

        return response()->json(['message' => 'Time entry updated.', 'data' => $data->load(['task', 'user'])]);
    }

    public function destroy($projectId, $taskId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $task = $project->tasks()->where('id', $taskId)->firstOrFail();
        $task->timeEntries()->where('id', $id)->firstOrFail();

        $data = $this->service->destroy($id);

        if ($data instanceof \Exception) {
            return response()->json(['message' => $data->getMessage()], 422);
        }

        return response()->json(['message' => 'Time entry deleted.']);
    }

    public function timerToggle($projectId, $taskId): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $project->tasks()->where('id', $taskId)->firstOrFail();

        $data = $this->service->toggleTimer($taskId, $projectId, auth()->id());

        if ($data instanceof \Exception) {
            return response()->json(['message' => $data->getMessage()], 422);
        }

        return response()->json(['message' => 'Timer toggled.', 'data' => $data]);
    }

    public function timesheetIndex()
    {
        return Inertia::render('timesheet/index');
    }

    public function timesheetFetch(): JsonResponse
    {
        $data = $this->service->all(
            allowedFilters: ['is_billable', 'project_id', 'date'],
            allowedSorts: ['date', 'duration_minutes', 'created_at'],
            withPaginate: true,
            relation: ['task', 'project', 'user'],
            perPage: request()->get('per_page', 50),
            orderColumn: 'date',
            orderPosition: 'desc',
            conditions: [['user_id', '=', auth()->id()]],
        );

        return response()->json($data);
    }
}
