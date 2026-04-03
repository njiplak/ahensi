<?php

namespace App\Http\Controllers\Project;

use App\Contract\Billing\BillingContract;
use App\Contract\Client\ClientContract;
use App\Contract\Project\ProjectContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\ProjectRequest;
use App\Models\Expense;
use App\Models\Milestone;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\Proposal;
use App\Models\TimeEntry;
use App\Models\User;
use App\Utils\WebResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ProjectController extends Controller
{
    protected ProjectContract $service;
    protected ClientContract $clientService;

    public function __construct(ProjectContract $service, ClientContract $clientService)
    {
        $this->service = $service;
        $this->clientService = $clientService;
    }

    public function index()
    {
        return Inertia::render(component: 'project/index');
    }

    public function fetch()
    {
        $data = $this->service->all(
            allowedFilters: ['name', 'status', 'type', 'priority', 'client_id'],
            allowedSorts: ['name', 'status', 'priority', 'start_date', 'due_date', 'created_at'],
            withPaginate: true,
            perPage: request()->get('per_page', 10)
        );
        return response()->json($data);
    }

    public function create(Request $request)
    {
        $prefill = [];
        $existingProject = null;

        if ($request->has('proposal_id')) {
            $proposal = Proposal::with('items', 'client')->findOrFail($request->proposal_id);

            $existingProject = Project::where('proposal_id', $proposal->id)->first();

            $totalEstimatedHours = $proposal->items->sum(fn ($item) => (float) ($item->estimated_hours ?? 0));

            $prefill = [
                'proposal_id' => $proposal->id,
                'client_id' => $proposal->client_id,
                'name' => $proposal->title,
                'description' => $proposal->summary,
                'budget_amount' => $proposal->total,
                'estimated_hours' => $totalEstimatedHours > 0 ? $totalEstimatedHours : null,
                'type' => 'fixed_price',
                'status' => 'draft',
                'priority' => 'medium',
                'milestones' => $proposal->items->map(fn ($item) => [
                    'name' => $item->title,
                    'description' => $item->description,
                    'amount' => round($item->quantity * $item->unit_price, 2),
                    'sort_order' => $item->sort_order,
                ])->all(),
            ];
        }

        return Inertia::render('project/form', [
            'clients' => $this->getClientOptions(),
            'prefill' => $prefill,
            'existingProject' => $existingProject ? [
                'id' => $existingProject->id,
                'name' => $existingProject->name,
            ] : null,
        ]);
    }

    public function store(ProjectRequest $request)
    {
        $payloads = $request->validated();
        $milestones = $payloads['milestones'] ?? [];
        unset($payloads['milestones']);
        $payloads['created_by'] = auth()->id();

        if (!empty($milestones)) {
            $data = $this->service->createWithMilestones($payloads, $milestones);
        } else {
            $data = $this->service->create($payloads);
        }

        if ($data instanceof \Exception) {
            return WebResponse::response($data, 'backoffice.project.index');
        }

        return WebResponse::response($data, ['backoffice.project.show', ['id' => $data->id]]);
    }

    public function show($id)
    {
        $data = $this->service->find($id);
        $data->load(['client', 'milestones', 'statuses']);

        $members = User::where('status', 'active')
            ->select('id', 'name', 'email', 'job_title')
            ->orderBy('name')
            ->get();

        // Billing summary
        $unbilledTimeEntryCount = TimeEntry::where('project_id', $id)
            ->where('is_billable', true)
            ->where('is_running', false)
            ->whereNull('invoice_id')
            ->count();

        $unbilledMilestoneCount = Milestone::where('project_id', $id)
            ->whereNotNull('amount')
            ->where('amount', '>', 0)
            ->whereNull('invoice_id')
            ->count();

        $unbilledExpenseCount = Expense::where('project_id', $id)
            ->where('is_billable', true)
            ->whereNull('invoice_id')
            ->count();

        $projectMemberCount = ProjectMember::where('project_id', $id)->count();

        return Inertia::render('project/show', [
            'project' => $data,
            'members' => $members,
            'projectMemberCount' => $projectMemberCount,
            'billingSummary' => [
                'unbilled_time_entries' => $unbilledTimeEntryCount,
                'unbilled_milestones' => $unbilledMilestoneCount,
                'unbilled_expenses' => $unbilledExpenseCount,
            ],
        ]);
    }

    public function edit($id)
    {
        $data = $this->service->find($id);
        return Inertia::render('project/form', [
            'project' => $data,
            'clients' => $this->getClientOptions(),
        ]);
    }

    public function update(ProjectRequest $request, $id)
    {
        $data = $this->service->update($id, $request->validated());
        return WebResponse::response($data, ['backoffice.project.show', ['id' => $id]]);
    }

    public function destroy($id)
    {
        $data = $this->service->destroy($id);
        return WebResponse::response($data, 'backoffice.project.index');
    }

    public function destroy_bulk(Request $request)
    {
        $data = $this->service->bulkDeleteByIds($request->ids ?? []);
        return WebResponse::response($data, 'backoffice.project.index');
    }

    private function getClientOptions(): array
    {
        $clients = $this->clientService->all(
            allowedFilters: [],
            allowedSorts: [],
            withPaginate: false,
            conditions: [['status', '=', 'active']],
        );

        return collect($clients)->map(fn ($client) => [
            'id' => $client->id,
            'name' => $client->name,
        ])->all();
    }
}
