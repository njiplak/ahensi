<?php

namespace App\Http\Controllers\RecurringInvoice;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\RecurringInvoiceSchedule;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RecurringInvoiceController extends Controller
{
    public function fetch($projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $schedules = RecurringInvoiceSchedule::where('project_id', $projectId)
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'frequency' => $s->frequency,
                'title' => $s->title,
                'description' => $s->description,
                'amount' => (float) $s->amount,
                'tax_rate' => (float) $s->tax_rate,
                'next_run_at' => $s->next_run_at->toDateString(),
                'last_generated_at' => $s->last_generated_at?->toDateString(),
                'generated_count' => $s->generated_count,
                'is_active' => $s->is_active,
            ]);

        return response()->json(['items' => $schedules]);
    }

    public function store(Request $request, $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $request->validate([
            'frequency' => ['required', 'string', 'in:weekly,monthly,quarterly,yearly'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'tax_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'next_run_at' => ['required', 'date', 'after_or_equal:today'],
        ]);

        $schedule = RecurringInvoiceSchedule::create([
            'project_id' => $projectId,
            'client_id' => $project->client_id,
            'frequency' => $request->frequency,
            'title' => $request->title,
            'description' => $request->description,
            'amount' => $request->amount,
            'tax_rate' => $request->tax_rate,
            'next_run_at' => $request->next_run_at,
            'created_by' => auth()->id(),
        ]);

        return response()->json(['message' => 'Recurring schedule created.', 'data' => $schedule], 201);
    }

    public function update(Request $request, $projectId, $id): JsonResponse
    {
        Project::findOrFail($projectId);
        $schedule = RecurringInvoiceSchedule::where('project_id', $projectId)
            ->where('id', $id)
            ->firstOrFail();

        $request->validate([
            'frequency' => ['required', 'string', 'in:weekly,monthly,quarterly,yearly'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'tax_rate' => ['required', 'numeric', 'min:0', 'max:100'],
            'next_run_at' => ['required', 'date'],
            'is_active' => ['required', 'boolean'],
        ]);

        $schedule->update($request->only([
            'frequency', 'title', 'description', 'amount', 'tax_rate', 'next_run_at', 'is_active',
        ]));

        return response()->json(['message' => 'Schedule updated.', 'data' => $schedule]);
    }

    public function destroy($projectId, $id): JsonResponse
    {
        Project::findOrFail($projectId);
        $schedule = RecurringInvoiceSchedule::where('project_id', $projectId)
            ->where('id', $id)
            ->firstOrFail();

        $schedule->delete();

        return response()->json(['message' => 'Schedule deleted.']);
    }
}
