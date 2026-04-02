<?php

namespace App\Http\Controllers\ProposalTemplate;

use App\Contract\ProposalTemplate\ProposalTemplateContract;
use App\Contract\Service\ServiceContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\ProposalTemplateRequest;
use App\Utils\WebResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ProposalTemplateController extends Controller
{
    protected ProposalTemplateContract $service;
    protected ServiceContract $serviceService;

    public function __construct(
        ProposalTemplateContract $service,
        ServiceContract $serviceService,
    ) {
        $this->service = $service;
        $this->serviceService = $serviceService;
    }

    public function index()
    {
        return Inertia::render(component: 'proposal-template/index');
    }

    public function fetch()
    {
        $data = $this->service->all(
            allowedFilters: ['name', 'category'],
            allowedSorts: ['name', 'category', 'created_at'],
            withPaginate: true,
            perPage: request()->get('per_page', 10)
        );
        return response()->json($data);
    }

    public function create()
    {
        return Inertia::render('proposal-template/form', [
            'services' => $this->getServiceOptions(),
        ]);
    }

    public function store(ProposalTemplateRequest $request)
    {
        $payloads = $request->validated();
        $items = $payloads['items'];
        unset($payloads['items']);
        $payloads['created_by'] = auth()->id();

        $data = $this->service->createWithItems($payloads, $items);
        return WebResponse::response($data, 'backoffice.proposal-template.index');
    }

    public function show($id)
    {
        $data = $this->service->find($id);
        return Inertia::render('proposal-template/form', [
            'template' => $data,
            'services' => $this->getServiceOptions(),
        ]);
    }

    public function update(ProposalTemplateRequest $request, $id)
    {
        $payloads = $request->validated();
        $items = $payloads['items'];
        unset($payloads['items']);

        $data = $this->service->updateWithItems($id, $payloads, $items);
        return WebResponse::response($data, 'backoffice.proposal-template.index');
    }

    public function destroy($id)
    {
        $data = $this->service->destroy($id);
        return WebResponse::response($data, 'backoffice.proposal-template.index');
    }

    public function destroy_bulk(Request $request)
    {
        $data = $this->service->bulkDeleteByIds($request->ids ?? []);
        return WebResponse::response($data, 'backoffice.proposal-template.index');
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
}
