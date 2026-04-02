<?php

namespace App\Http\Controllers\TaskTemplate;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\TaskTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class TaskTemplateController extends Controller
{
    public function index()
    {
        return Inertia::render('task-template/index');
    }

    public function fetch(): JsonResponse
    {
        $templates = TaskTemplate::withCount('items')
            ->orderBy('name')
            ->get()
            ->map(fn ($t) => [
                'id' => $t->id,
                'name' => $t->name,
                'description' => $t->description,
                'items_count' => $t->items_count,
                'created_at' => $t->created_at->toIso8601String(),
            ]);

        return response()->json(['items' => $templates]);
    }

    public function show($id): JsonResponse
    {
        $template = TaskTemplate::with('items')->findOrFail($id);

        return response()->json(['data' => $template]);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'items' => ['nullable', 'array'],
            'items.*.name' => ['required', 'string', 'max:255'],
            'items.*.description' => ['nullable', 'string'],
            'items.*.priority' => ['required', 'string', 'in:low,medium,high,urgent'],
            'items.*.estimated_hours' => ['nullable', 'numeric', 'min:0'],
        ]);

        try {
            DB::beginTransaction();

            $template = TaskTemplate::create($request->only(['name', 'description']));

            foreach ($request->items ?? [] as $i => $item) {
                $template->items()->create([...$item, 'sort_order' => $i]);
            }

            DB::commit();

            return response()->json(['message' => 'Template created.', 'data' => $template->load('items')], 201);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    public function update(Request $request, $id): JsonResponse
    {
        $template = TaskTemplate::findOrFail($id);

        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
            'items' => ['nullable', 'array'],
            'items.*.name' => ['required', 'string', 'max:255'],
            'items.*.description' => ['nullable', 'string'],
            'items.*.priority' => ['required', 'string', 'in:low,medium,high,urgent'],
            'items.*.estimated_hours' => ['nullable', 'numeric', 'min:0'],
        ]);

        try {
            DB::beginTransaction();

            $template->update($request->only(['name', 'description']));
            $template->items()->delete();

            foreach ($request->items ?? [] as $i => $item) {
                $template->items()->create([...$item, 'sort_order' => $i]);
            }

            DB::commit();

            return response()->json(['message' => 'Template updated.', 'data' => $template->load('items')]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    public function destroy($id): JsonResponse
    {
        TaskTemplate::findOrFail($id)->delete();

        return response()->json(['message' => 'Template deleted.']);
    }

    public function apply(Request $request, $id): JsonResponse
    {
        $template = TaskTemplate::with('items')->findOrFail($id);

        $request->validate([
            'project_id' => ['required', 'exists:projects,id'],
            'milestone_id' => ['nullable', 'exists:milestones,id'],
        ]);

        $project = Project::findOrFail($request->project_id);
        $maxOrder = $project->tasks()->max('sort_order') ?? -1;

        foreach ($template->items as $item) {
            $project->tasks()->create([
                'milestone_id' => $request->milestone_id,
                'name' => $item->name,
                'description' => $item->description,
                'status' => 'todo',
                'priority' => $item->priority,
                'estimated_hours' => $item->estimated_hours,
                'sort_order' => ++$maxOrder,
                'created_by' => auth()->id(),
            ]);
        }

        return response()->json(['message' => "{$template->items->count()} tasks created from template."]);
    }
}
