<?php

namespace App\Http\Controllers\OnboardingItem;

use App\Http\Controllers\Controller;
use App\Models\Client;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class OnboardingItemController extends Controller
{
    public function fetch($clientId): JsonResponse
    {
        $client = Client::findOrFail($clientId);

        return response()->json(['items' => $client->onboardingItems]);
    }

    public function store(Request $request, $clientId): JsonResponse
    {
        $client = Client::findOrFail($clientId);

        $request->validate([
            'name' => ['required', 'string', 'max:255'],
        ]);

        $maxOrder = $client->onboardingItems()->max('sort_order') ?? -1;

        $item = $client->onboardingItems()->create([
            'name' => $request->name,
            'sort_order' => $maxOrder + 1,
        ]);

        return response()->json(['message' => 'Item added.', 'data' => $item], 201);
    }

    public function toggle($clientId, $id): JsonResponse
    {
        $client = Client::findOrFail($clientId);
        $item = $client->onboardingItems()->where('id', $id)->firstOrFail();

        $item->update(['is_completed' => !$item->is_completed]);

        return response()->json(['message' => 'Item toggled.', 'data' => $item]);
    }

    public function destroy($clientId, $id): JsonResponse
    {
        $client = Client::findOrFail($clientId);
        $item = $client->onboardingItems()->where('id', $id)->firstOrFail();

        $item->delete();

        return response()->json(['message' => 'Item deleted.']);
    }
}
