<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Referral;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReferralController extends Controller
{
    public function fetch(int $clientId): JsonResponse
    {
        $items = Referral::where('referrer_client_id', $clientId)
            ->with(['referredClient:id,name', 'referredLead:id,company_name', 'creator:id,name'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['items' => $items]);
    }

    public function store(Request $request, int $clientId): JsonResponse
    {
        $validated = $request->validate([
            'referred_name' => ['required', 'string', 'max:255'],
            'referred_client_id' => ['nullable', 'exists:clients,id'],
            'referred_lead_id' => ['nullable', 'exists:leads,id'],
            'status' => ['required', 'string', 'in:pending,converted,lost'],
            'reward_notes' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
        ]);

        $validated['referrer_client_id'] = $clientId;
        $validated['created_by'] = auth()->id();

        $item = Referral::create($validated);

        return response()->json(['item' => $item->load(['referredClient:id,name', 'referredLead:id,company_name', 'creator:id,name'])], 201);
    }

    public function update(Request $request, int $clientId, int $id): JsonResponse
    {
        $item = Referral::where('referrer_client_id', $clientId)->where('id', $id)->firstOrFail();

        $validated = $request->validate([
            'status' => ['required', 'string', 'in:pending,converted,lost'],
            'reward_notes' => ['nullable', 'string'],
        ]);

        $item->update($validated);

        return response()->json(['item' => $item->fresh(['referredClient:id,name', 'referredLead:id,company_name', 'creator:id,name'])]);
    }

    public function destroy(int $clientId, int $id): JsonResponse
    {
        Referral::where('referrer_client_id', $clientId)->where('id', $id)->firstOrFail()->delete();

        return response()->json(['message' => 'Deleted']);
    }
}
