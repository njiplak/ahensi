<?php

namespace App\Http\Controllers\Lead;

use App\Http\Controllers\Controller;
use App\Models\Lead;
use App\Models\LeadFollowUp;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LeadFollowUpController extends Controller
{
    private const TYPES = ['call', 'email', 'meeting', 'send_proposal', 'other'];

    public function fetch($leadId): JsonResponse
    {
        $lead = Lead::findOrFail($leadId);

        $followUps = $lead->followUps()
            ->with('assignee:id,name', 'creator:id,name')
            ->get();

        return response()->json(['items' => $followUps]);
    }

    public function store(Request $request, $leadId): JsonResponse
    {
        $lead = Lead::findOrFail($leadId);

        $validated = $request->validate([
            'type' => ['required', 'string', Rule::in(self::TYPES)],
            'note' => ['nullable', 'string', 'max:1000'],
            'due_date' => ['required', 'date'],
            'assigned_to' => ['required', 'exists:users,id'],
        ]);

        $validated['created_by'] = auth()->id();

        $followUp = $lead->followUps()->create($validated);
        $followUp->load('assignee:id,name', 'creator:id,name');

        return response()->json(['message' => 'Follow-up created.', 'data' => $followUp], 201);
    }

    public function toggle($leadId, $id): JsonResponse
    {
        $lead = Lead::findOrFail($leadId);
        $followUp = $lead->followUps()->findOrFail($id);

        $followUp->completed_at = $followUp->completed_at ? null : now();
        $followUp->save();

        $followUp->load('assignee:id,name', 'creator:id,name');

        return response()->json(['message' => 'Follow-up updated.', 'data' => $followUp]);
    }

    public function destroy($leadId, $id): JsonResponse
    {
        $lead = Lead::findOrFail($leadId);
        $followUp = $lead->followUps()->findOrFail($id);

        $followUp->delete();

        return response()->json(['message' => 'Follow-up deleted.']);
    }
}
