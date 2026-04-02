<?php

namespace App\Http\Controllers\Lead;

use App\Http\Controllers\Controller;
use App\Models\Lead;
use App\Models\LeadActivity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LeadActivityController extends Controller
{
    private const MANUAL_TYPES = ['note', 'call', 'email', 'meeting'];

    public function fetch($leadId): JsonResponse
    {
        $lead = Lead::findOrFail($leadId);

        $activities = $lead->activities()
            ->with('user:id,name')
            ->get();

        return response()->json(['items' => $activities]);
    }

    public function store(Request $request, $leadId): JsonResponse
    {
        $lead = Lead::findOrFail($leadId);

        $request->validate([
            'type' => ['required', 'string', Rule::in(self::MANUAL_TYPES)],
            'description' => ['required', 'string', 'max:5000'],
        ]);

        $activity = $lead->activities()->create([
            'user_id' => auth()->id(),
            'type' => $request->type,
            'description' => $request->description,
        ]);

        $activity->load('user:id,name');

        return response()->json(['message' => 'Activity added.', 'data' => $activity], 201);
    }

    public function destroy($leadId, $id): JsonResponse
    {
        $lead = Lead::findOrFail($leadId);
        $activity = $lead->activities()->where('id', $id)->firstOrFail();

        if (!in_array($activity->type, self::MANUAL_TYPES)) {
            return response()->json(['message' => 'System activities cannot be deleted.'], 403);
        }

        if ($activity->user_id !== auth()->id()) {
            return response()->json(['message' => 'You can only delete your own activities.'], 403);
        }

        $activity->delete();

        return response()->json(['message' => 'Activity deleted.']);
    }
}
