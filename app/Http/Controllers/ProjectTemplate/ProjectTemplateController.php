<?php

namespace App\Http\Controllers\ProjectTemplate;

use App\Http\Controllers\Controller;
use App\Models\ProjectTemplate;
use App\Models\ProjectTemplateMilestone;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class ProjectTemplateController extends Controller
{
    public function index()
    {
        return Inertia::render('project-template/index');
    }

    public function fetch()
    {
        $templates = ProjectTemplate::withCount('milestones')
            ->orderByDesc('updated_at')
            ->paginate(request()->get('per_page', 10));

        return response()->json($templates);
    }

    public function create()
    {
        return Inertia::render('project-template/form');
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'type' => ['required', 'string', 'in:fixed_price,hourly,retainer'],
            'estimated_hours' => ['nullable', 'numeric', 'min:0'],
            'milestones' => ['nullable', 'array'],
            'milestones.*.name' => ['required', 'string', 'max:255'],
            'milestones.*.description' => ['nullable', 'string'],
        ]);

        $template = DB::transaction(function () use ($request) {
            $template = ProjectTemplate::create($request->only(['name', 'description', 'type', 'estimated_hours']));

            foreach ($request->milestones ?? [] as $i => $item) {
                $template->milestones()->create([
                    'name' => $item['name'],
                    'description' => $item['description'] ?? null,
                    'sort_order' => $i,
                ]);
            }

            return $template->load('milestones');
        });

        return response()->json(['message' => 'Template created.', 'data' => $template], 201);
    }

    public function show($id)
    {
        $template = ProjectTemplate::with('milestones')->findOrFail($id);
        return Inertia::render('project-template/form', [
            'template' => $template,
        ]);
    }

    public function update(Request $request, $id): JsonResponse
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'type' => ['required', 'string', 'in:fixed_price,hourly,retainer'],
            'estimated_hours' => ['nullable', 'numeric', 'min:0'],
            'milestones' => ['nullable', 'array'],
            'milestones.*.name' => ['required', 'string', 'max:255'],
            'milestones.*.description' => ['nullable', 'string'],
        ]);

        $template = ProjectTemplate::findOrFail($id);

        DB::transaction(function () use ($request, $template) {
            $template->update($request->only(['name', 'description', 'type', 'estimated_hours']));

            $template->milestones()->delete();
            foreach ($request->milestones ?? [] as $i => $item) {
                $template->milestones()->create([
                    'name' => $item['name'],
                    'description' => $item['description'] ?? null,
                    'sort_order' => $i,
                ]);
            }
        });

        return response()->json(['message' => 'Template updated.', 'data' => $template->load('milestones')]);
    }

    public function destroy($id): JsonResponse
    {
        ProjectTemplate::findOrFail($id)->delete();
        return response()->json(['message' => 'Template deleted.']);
    }

    public function destroy_bulk(Request $request): JsonResponse
    {
        ProjectTemplate::whereIn('id', $request->ids ?? [])->delete();
        return response()->json(['message' => 'Templates deleted.']);
    }
}
