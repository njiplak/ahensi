<?php

namespace App\Http\Controllers\Contract;

use App\Contract\Client\ClientContract;
use App\Contract\Contract\ContractContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\ContractRequest;
use App\Models\Proposal;
use App\Models\Project;
use App\Utils\WebResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ContractController extends Controller
{
    protected ContractContract $service;

    protected ClientContract $clientService;

    public function __construct(ContractContract $service, ClientContract $clientService)
    {
        $this->service = $service;
        $this->clientService = $clientService;
    }

    public function index()
    {
        return Inertia::render('contract/index');
    }

    public function fetch()
    {
        $data = $this->service->all(
            allowedFilters: ['title', 'status', 'client_id'],
            allowedSorts: ['title', 'status', 'start_date', 'end_date', 'created_at'],
            withPaginate: true,
            perPage: request()->get('per_page', 10),
        );

        return response()->json($data);
    }

    public function create(Request $request)
    {
        $prefill = [];

        if ($request->has('proposal_id')) {
            $proposal = Proposal::with('items', 'client')->findOrFail($request->proposal_id);

            $deliverables = $proposal->items->map(fn ($item, $idx) => ($idx + 1) . '. ' . $item->title .
                ($item->description ? ' — ' . $item->description : '') .
                ' (' . ucfirst($item->unit) . ': ' . number_format($item->quantity) . ' × ' .
                number_format($item->unit_price, 0, ',', '.') . ')'
            )->implode("\n");

            $prefill = [
                'proposal_id' => $proposal->id,
                'client_id' => $proposal->client_id,
                'title' => 'Contract — ' . $proposal->title,
                'scope' => $proposal->summary,
                'deliverables' => $deliverables,
                'payment_terms' => $proposal->terms,
                'total_value' => $proposal->total,
            ];
        }

        return Inertia::render('contract/form', [
            'clients' => $this->getClientOptions(),
            'proposals' => $this->getProposalOptions(),
            'projects' => $this->getProjectOptions(),
            'prefill' => $prefill,
        ]);
    }

    public function store(ContractRequest $request)
    {
        $payloads = $request->validated();
        $payloads['created_by'] = auth()->id();

        $data = $this->service->create($payloads);

        return WebResponse::response($data, 'backoffice.contract.index');
    }

    public function show($id)
    {
        $data = $this->service->find($id);

        return Inertia::render('contract/form', [
            'contract' => $data,
            'clients' => $this->getClientOptions(),
            'proposals' => $this->getProposalOptions(),
            'projects' => $this->getProjectOptions(),
        ]);
    }

    public function update(ContractRequest $request, $id)
    {
        $payloads = $request->validated();
        $data = $this->service->update($id, $payloads);

        return WebResponse::response($data, 'backoffice.contract.index');
    }

    public function destroy($id)
    {
        $data = $this->service->destroy($id);

        return WebResponse::response($data, 'backoffice.contract.index');
    }

    public function destroy_bulk(Request $request)
    {
        $data = $this->service->bulkDeleteByIds($request->ids ?? []);

        return WebResponse::response($data, 'backoffice.contract.index');
    }

    public function markAsSent($id)
    {
        $data = $this->service->markAsSent($id);

        return WebResponse::response($data, 'backoffice.contract.index');
    }

    private function getClientOptions(): array
    {
        $clients = $this->clientService->all(
            allowedFilters: [],
            allowedSorts: [],
            withPaginate: false,
            conditions: [['status', '=', 'active']],
        );

        return collect($clients)->map(fn ($c) => ['id' => $c->id, 'name' => $c->name])->all();
    }

    private function getProposalOptions(): array
    {
        return Proposal::where('status', 'accepted')
            ->select('id', 'code', 'title', 'client_id')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($p) => [
                'id' => $p->id,
                'label' => $p->code . ' — ' . $p->title,
                'client_id' => $p->client_id,
            ])
            ->all();
    }

    private function getProjectOptions(): array
    {
        return Project::whereIn('status', ['draft', 'active'])
            ->select('id', 'code', 'name', 'client_id')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($p) => [
                'id' => $p->id,
                'label' => $p->code . ' — ' . $p->name,
                'client_id' => $p->client_id,
            ])
            ->all();
    }
}
