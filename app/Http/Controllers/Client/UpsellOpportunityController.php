<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\UpsellOpportunity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UpsellOpportunityController extends Controller
{
    public function fetch(int $clientId): JsonResponse
    {
        $items = UpsellOpportunity::where('client_id', $clientId)
            ->with(['user:id,name', 'service:id,name'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['items' => $items]);
    }

    public function store(Request $request, int $clientId): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'service_id' => ['nullable', 'exists:services,id'],
            'estimated_value' => ['nullable', 'numeric', 'min:0'],
            'status' => ['required', 'string', 'in:identified,proposed,won,lost'],
        ]);

        $validated['client_id'] = $clientId;
        $validated['user_id'] = auth()->id();

        $item = UpsellOpportunity::create($validated);

        return response()->json(['item' => $item->load(['user:id,name', 'service:id,name'])], 201);
    }

    public function update(Request $request, int $clientId, int $id): JsonResponse
    {
        $item = UpsellOpportunity::where('client_id', $clientId)->where('id', $id)->firstOrFail();

        $validated = $request->validate([
            'status' => ['required', 'string', 'in:identified,proposed,won,lost'],
        ]);

        $item->update($validated);

        return response()->json(['item' => $item->fresh(['user:id,name', 'service:id,name'])]);
    }

    public function destroy(int $clientId, int $id): JsonResponse
    {
        UpsellOpportunity::where('client_id', $clientId)->where('id', $id)->firstOrFail()->delete();

        return response()->json(['message' => 'Deleted']);
    }
}
