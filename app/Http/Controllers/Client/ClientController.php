<?php

namespace App\Http\Controllers\Client;

use App\Contract\Client\ClientContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\ClientRequest;
use App\Models\ClientComment;
use App\Models\ClientSurvey;
use App\Models\Invoice;
use App\Models\Milestone;
use App\Models\Project;
use App\Utils\WebResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;

class ClientController extends Controller
{
    protected ClientContract $service;

    public function __construct(ClientContract $service)
    {
        $this->service = $service;
    }

    public function index()
    {
        return Inertia::render(component: 'client/index');
    }

    public function fetch()
    {
        $data = $this->service->all(
            allowedFilters: ['name', 'status', 'industry', 'city', 'type', 'revenue_tier', 'engagement_level'],
            allowedSorts: ['name', 'status', 'created_at'],
            withPaginate: true,
            perPage: request()->get('per_page', 10)
        );
        return response()->json($data);
    }

    public function create()
    {
        return Inertia::render('client/form');
    }

    public function store(ClientRequest $request)
    {
        $payloads = $request->validated();
        $payloads['created_by'] = auth()->id();
        $data = $this->service->create($payloads);
        return WebResponse::response($data, 'backoffice.client.index');
    }

    public function show($id)
    {
        $data = $this->service->find($id);

        $healthScore = $this->computeHealthScore($id);

        $surveys = ClientSurvey::where('client_id', $id)
            ->with('project:id,name,code')
            ->orderByDesc('created_at')
            ->limit(10)
            ->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'project_name' => $s->project?->name,
                'project_code' => $s->project?->code,
                'rating' => $s->rating,
                'feedback' => $s->feedback,
                'responded_at' => $s->responded_at?->toIso8601String(),
                'created_at' => $s->created_at->toIso8601String(),
            ]);

        return Inertia::render('client/form', [
            'client' => $data,
            'healthScore' => $healthScore,
            'surveys' => $surveys,
        ]);
    }

    private function computeHealthScore(int $clientId): array
    {
        // On-time delivery (40%)
        $completedProjects = Project::where('client_id', $clientId)
            ->where('status', 'completed')
            ->whereNotNull('due_date')
            ->whereNotNull('completed_at')
            ->get(['due_date', 'completed_at']);

        $onTimeScore = 50;
        if ($completedProjects->isNotEmpty()) {
            $onTime = $completedProjects->filter(fn ($p) => $p->completed_at->lte($p->due_date))->count();
            $onTimeScore = round(($onTime / $completedProjects->count()) * 100);
        }

        // Payment timeliness (30%)
        $paidInvoices = Invoice::where('client_id', $clientId)
            ->where('status', 'paid')
            ->whereNotNull('due_date')
            ->whereNotNull('paid_at')
            ->get(['due_date', 'paid_at']);

        $paymentScore = 50;
        if ($paidInvoices->isNotEmpty()) {
            $onTimePaid = $paidInvoices->filter(fn ($i) => $i->paid_at->lte($i->due_date))->count();
            $paymentScore = round(($onTimePaid / $paidInvoices->count()) * 100);
        }

        // Revision efficiency (20%) — fewer revisions = better
        $projectIds = Project::where('client_id', $clientId)->pluck('id');
        $avgRevisions = Milestone::whereIn('project_id', $projectIds)->avg('revision_count') ?? 0;
        $revisionScore = max(0, 100 - ($avgRevisions * 25)); // 0 revisions = 100, 4+ = 0

        // Engagement (10%)
        $hasPortal = Project::where('client_id', $clientId)->exists();
        $hasComments = ClientComment::where('client_id', $clientId)->exists();
        $engagementScore = ($hasPortal ? 50 : 0) + ($hasComments ? 50 : 0);

        $overall = round(
            ($onTimeScore * 0.4) + ($paymentScore * 0.3) + ($revisionScore * 0.2) + ($engagementScore * 0.1)
        );
        $overall = max(0, min(100, $overall));

        return [
            'score' => $overall,
            'on_time_delivery' => $onTimeScore,
            'payment_timeliness' => $paymentScore,
            'revision_efficiency' => round($revisionScore),
            'engagement' => $engagementScore,
        ];
    }

    public function update(ClientRequest $request, $id)
    {
        $data = $this->service->update($id, $request->validated());
        return WebResponse::response($data, 'backoffice.client.index');
    }

    public function destroy($id)
    {
        $data = $this->service->destroy($id);
        return WebResponse::response($data, 'backoffice.client.index');
    }

    public function regenerateToken($id): JsonResponse
    {
        $client = $this->service->find($id);
        $client->portal_token = Str::random(64);
        $client->save();

        return response()->json([
            'message' => 'Portal token regenerated.',
            'portal_token' => $client->portal_token,
            'portal_url' => url('/portal/' . $client->portal_token),
        ]);
    }

    public function destroy_bulk(Request $request)
    {
        $data = $this->service->bulkDeleteByIds($request->ids ?? []);
        return WebResponse::response($data, 'backoffice.client.index');
    }
}
