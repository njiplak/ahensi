<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\AccountReview;
use App\Models\AccountReviewTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AccountReviewController extends Controller
{
    public function fetch(int $clientId): JsonResponse
    {
        $items = AccountReview::where('client_id', $clientId)
            ->with(['user:id,name', 'template:id,name'])
            ->orderByDesc('created_at')
            ->get();

        $templates = AccountReviewTemplate::select('id', 'name', 'sections')->orderBy('name')->get();

        return response()->json(['items' => $items, 'templates' => $templates]);
    }

    public function store(Request $request, int $clientId): JsonResponse
    {
        $validated = $request->validate([
            'template_id' => ['nullable', 'exists:account_review_templates,id'],
            'period' => ['required', 'string', 'max:50'],
            'content' => ['required', 'array'],
            'notes' => ['nullable', 'string'],
        ]);

        $validated['client_id'] = $clientId;
        $validated['user_id'] = auth()->id();

        $item = AccountReview::create($validated);

        return response()->json(['item' => $item->load(['user:id,name', 'template:id,name'])], 201);
    }

    public function destroy(int $clientId, int $id): JsonResponse
    {
        AccountReview::where('client_id', $clientId)->where('id', $id)->firstOrFail()->delete();

        return response()->json(['message' => 'Deleted']);
    }

    public function templateIndex(): JsonResponse
    {
        $templates = AccountReviewTemplate::with('creator:id,name')
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['items' => $templates]);
    }

    public function templateStore(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'sections' => ['required', 'array', 'min:1'],
            'sections.*' => ['required', 'string', 'max:255'],
        ]);

        $validated['created_by'] = auth()->id();

        $template = AccountReviewTemplate::create($validated);

        return response()->json(['item' => $template], 201);
    }

    public function templateDestroy(int $id): JsonResponse
    {
        AccountReviewTemplate::findOrFail($id)->delete();

        return response()->json(['message' => 'Deleted']);
    }
}
