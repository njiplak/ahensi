<?php

namespace App\Http\Controllers\Lead;

use App\Http\Controllers\Controller;
use App\Models\Lead;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LeadContactController extends Controller
{
    private const ROLES = ['decision_maker', 'technical', 'billing', 'champion', 'contact'];

    public function fetch($leadId): JsonResponse
    {
        $lead = Lead::findOrFail($leadId);

        return response()->json(['items' => $lead->contacts]);
    }

    public function store(Request $request, $leadId): JsonResponse
    {
        $lead = Lead::findOrFail($leadId);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'role' => ['required', 'string', Rule::in(self::ROLES)],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'is_primary' => ['boolean'],
        ]);

        // If setting as primary, unset existing primary
        if (!empty($validated['is_primary'])) {
            $lead->contacts()->update(['is_primary' => false]);
        }

        $contact = $lead->contacts()->create($validated);

        return response()->json(['message' => 'Contact added.', 'data' => $contact], 201);
    }

    public function update(Request $request, $leadId, $id): JsonResponse
    {
        $lead = Lead::findOrFail($leadId);
        $contact = $lead->contacts()->findOrFail($id);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'role' => ['required', 'string', Rule::in(self::ROLES)],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'is_primary' => ['boolean'],
        ]);

        if (!empty($validated['is_primary']) && !$contact->is_primary) {
            $lead->contacts()->where('id', '!=', $id)->update(['is_primary' => false]);
        }

        $contact->update($validated);

        return response()->json(['message' => 'Contact updated.', 'data' => $contact]);
    }

    public function destroy($leadId, $id): JsonResponse
    {
        $lead = Lead::findOrFail($leadId);
        $contact = $lead->contacts()->findOrFail($id);

        $contact->delete();

        return response()->json(['message' => 'Contact deleted.']);
    }
}
