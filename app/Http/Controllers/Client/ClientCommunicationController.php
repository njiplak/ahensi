<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\ClientCommunication;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClientCommunicationController extends Controller
{
    public function fetch(int $clientId): JsonResponse
    {
        $items = ClientCommunication::where('client_id', $clientId)
            ->with('user:id,name')
            ->orderByDesc('occurred_at')
            ->get();

        return response()->json(['items' => $items]);
    }

    public function store(Request $request, int $clientId): JsonResponse
    {
        $validated = $request->validate([
            'type' => ['required', 'string', 'in:email,call,meeting,note'],
            'subject' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'contact_person' => ['nullable', 'string', 'max:255'],
            'occurred_at' => ['required', 'date'],
        ]);

        $validated['client_id'] = $clientId;
        $validated['user_id'] = auth()->id();

        $item = ClientCommunication::create($validated);

        return response()->json(['item' => $item->load('user:id,name')], 201);
    }

    public function destroy(int $clientId, int $id): JsonResponse
    {
        ClientCommunication::where('client_id', $clientId)->where('id', $id)->firstOrFail()->delete();

        return response()->json(['message' => 'Deleted']);
    }
}
