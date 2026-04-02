<?php

namespace App\Http\Controllers\Lead;

use App\Http\Controllers\Controller;
use App\Models\EmailTemplate;
use App\Models\Lead;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class EmailTemplateController extends Controller
{
    public function fetch(): JsonResponse
    {
        $templates = EmailTemplate::where('is_active', true)
            ->orderBy('category')
            ->orderBy('name')
            ->get();

        return response()->json(['items' => $templates]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', Rule::in(EmailTemplate::CATEGORIES)],
            'subject' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:10000'],
        ]);

        $validated['created_by'] = auth()->id();

        $template = EmailTemplate::create($validated);

        return response()->json(['message' => 'Template created.', 'data' => $template], 201);
    }

    public function update(Request $request, $id): JsonResponse
    {
        $template = EmailTemplate::findOrFail($id);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', Rule::in(EmailTemplate::CATEGORIES)],
            'subject' => ['required', 'string', 'max:255'],
            'body' => ['required', 'string', 'max:10000'],
        ]);

        $template->update($validated);

        return response()->json(['message' => 'Template updated.', 'data' => $template]);
    }

    public function destroy($id): JsonResponse
    {
        $template = EmailTemplate::findOrFail($id);
        $template->delete();

        return response()->json(['message' => 'Template deleted.']);
    }

    public function preview(Request $request, $id): JsonResponse
    {
        $template = EmailTemplate::findOrFail($id);

        $request->validate([
            'lead_id' => ['required', 'exists:leads,id'],
        ]);

        $lead = Lead::findOrFail($request->lead_id);
        $merged = $template->merge($lead);

        return response()->json(['data' => $merged]);
    }
}
