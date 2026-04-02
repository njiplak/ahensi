<?php

namespace App\Http\Controllers\Proposal;

use App\Contract\Client\ClientContract;
use App\Contract\Lead\LeadContract;
use App\Contract\Proposal\ProposalContract;
use App\Contract\Service\ServiceContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\ProposalRequest;
use App\Models\User;
use App\Utils\WebResponse;
use Illuminate\Support\Facades\Request;
use Inertia\Inertia;

class ProposalController extends Controller
{
    protected ProposalContract $service;
    protected ClientContract $clientService;
    protected LeadContract $leadService;
    protected ServiceContract $serviceService;

    public function __construct(
        ProposalContract $service,
        ClientContract $clientService,
        LeadContract $leadService,
        ServiceContract $serviceService,
    ) {
        $this->service = $service;
        $this->clientService = $clientService;
        $this->leadService = $leadService;
        $this->serviceService = $serviceService;
    }

    public function index()
    {
        return Inertia::render(component: 'proposal/index');
    }

    public function fetch()
    {
        $data = $this->service->all(
            allowedFilters: ['title', 'status', 'client_id'],
            allowedSorts: ['title', 'status', 'valid_until', 'created_at'],
            withPaginate: true,
            perPage: request()->get('per_page', 10)
        );
        return response()->json($data);
    }

    public function create()
    {
        return Inertia::render('proposal/form', [
            'clients' => $this->getClientOptions(),
            'leads' => $this->getLeadOptions(),
            'services' => $this->getServiceOptions(),
            'avgCostRate' => $this->getAverageCostRate(),
        ]);
    }

    public function store(ProposalRequest $request)
    {
        $payloads = $request->validated();
        $items = $payloads['items'];
        unset($payloads['items']);
        $payloads['created_by'] = auth()->id();

        $data = $this->service->createWithItems($payloads, $items);
        return WebResponse::response($data, 'backoffice.proposal.index');
    }

    public function show($id)
    {
        $data = $this->service->find($id);
        return Inertia::render('proposal/form', [
            'proposal' => $data,
            'clients' => $this->getClientOptions(),
            'leads' => $this->getLeadOptions(),
            'services' => $this->getServiceOptions(),
            'avgCostRate' => $this->getAverageCostRate(),
        ]);
    }

    public function update(ProposalRequest $request, $id)
    {
        $payloads = $request->validated();
        $items = $payloads['items'];
        unset($payloads['items']);

        $data = $this->service->updateWithItems($id, $payloads, $items);
        return WebResponse::response($data, 'backoffice.proposal.index');
    }

    public function destroy($id)
    {
        $data = $this->service->destroy($id);
        return WebResponse::response($data, 'backoffice.proposal.index');
    }

    public function destroy_bulk(Request $request)
    {
        $data = $this->service->bulkDeleteByIds($request->ids ?? []);
        return WebResponse::response($data, 'backoffice.proposal.index');
    }

    public function markAsSent($id)
    {
        $data = $this->service->markAsSent($id);
        return WebResponse::response($data, 'backoffice.proposal.index');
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

    private function getLeadOptions(): array
    {
        $leads = $this->leadService->all(
            allowedFilters: [],
            allowedSorts: [],
            withPaginate: false,
        );
        return collect($leads)->map(fn ($l) => [
            'id' => $l->id,
            'company_name' => $l->company_name,
            'status' => $l->status,
        ])->all();
    }

    private function getServiceOptions(): array
    {
        $services = $this->serviceService->all(
            allowedFilters: [],
            allowedSorts: [],
            withPaginate: false,
            conditions: [['status', '=', 'active']],
        );
        return collect($services)->map(fn ($s) => [
            'id' => $s->id,
            'name' => $s->name,
            'description' => $s->description,
            'base_price' => $s->base_price,
            'pricing_unit' => $s->pricing_unit,
        ])->all();
    }

    private function getAverageCostRate(): float
    {
        return (float) User::where('status', 'active')
            ->whereNotNull('hourly_cost_rate')
            ->where('hourly_cost_rate', '>', 0)
            ->avg('hourly_cost_rate') ?? 0;
    }
}
