<?php

namespace App\Http\Controllers\Invoice;

use App\Contract\Client\ClientContract;
use App\Contract\Invoice\InvoiceContract;
use App\Contract\Project\ProjectContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\InvoiceRequest;
use App\Models\Proposal;
use App\Models\Setting;
use App\Utils\WebResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Request as FacadeRequest;
use Inertia\Inertia;

class InvoiceController extends Controller
{
    protected InvoiceContract $service;
    protected ClientContract $clientService;
    protected ProjectContract $projectService;

    public function __construct(
        InvoiceContract $service,
        ClientContract $clientService,
        ProjectContract $projectService,
    ) {
        $this->service = $service;
        $this->clientService = $clientService;
        $this->projectService = $projectService;
    }

    public function index()
    {
        return Inertia::render(component: 'invoice/index');
    }

    public function fetch()
    {
        $data = $this->service->all(
            allowedFilters: ['title', 'status', 'client_id'],
            allowedSorts: ['title', 'status', 'issue_date', 'due_date', 'created_at'],
            withPaginate: true,
            perPage: request()->get('per_page', 10)
        );
        return response()->json($data);
    }

    public function create(Request $request)
    {
        $prefill = [];

        if ($request->has('proposal_id')) {
            $proposal = Proposal::with('items', 'client')->findOrFail($request->proposal_id);
            $prefill = [
                'client_id' => $proposal->client_id,
                'proposal_id' => $proposal->id,
                'project_id' => null,
                'title' => "Invoice — {$proposal->title}",
                'discount_type' => $proposal->discount_type,
                'discount_value' => $proposal->discount_value,
                'tax_rate' => $proposal->tax_rate,
                'items' => $proposal->items->map(fn ($item) => [
                    'service_id' => $item->service_id,
                    'title' => $item->title,
                    'description' => $item->description,
                    'quantity' => $item->quantity,
                    'unit' => $item->unit,
                    'unit_price' => $item->unit_price,
                    'sort_order' => $item->sort_order,
                ])->all(),
            ];
        }

        return Inertia::render('invoice/form', [
            'clients' => $this->getClientOptions(),
            'projects' => $this->getProjectOptions(),
            'prefill' => $prefill,
            'bankDefaults' => $this->getBankDefaults(),
        ]);
    }

    public function store(InvoiceRequest $request)
    {
        $payloads = $request->validated();
        $items = $payloads['items'];
        unset($payloads['items']);
        $payloads['created_by'] = auth()->id();

        $data = $this->service->createWithItems($payloads, $items);
        return WebResponse::response($data, 'backoffice.invoice.index');
    }

    public function show($id)
    {
        $data = $this->service->find($id);
        return Inertia::render('invoice/form', [
            'invoice' => $data,
            'clients' => $this->getClientOptions(),
            'projects' => $this->getProjectOptions(),
            'bankDefaults' => $this->getBankDefaults(),
        ]);
    }

    public function update(InvoiceRequest $request, $id)
    {
        $payloads = $request->validated();
        $items = $payloads['items'];
        unset($payloads['items']);

        $data = $this->service->updateWithItems($id, $payloads, $items);
        return WebResponse::response($data, 'backoffice.invoice.index');
    }

    public function destroy($id)
    {
        $data = $this->service->destroy($id);
        return WebResponse::response($data, 'backoffice.invoice.index');
    }

    public function destroy_bulk(FacadeRequest $request)
    {
        $data = $this->service->bulkDeleteByIds($request->ids ?? []);
        return WebResponse::response($data, 'backoffice.invoice.index');
    }

    public function markAsSent($id)
    {
        $data = $this->service->markAsSent($id);
        return WebResponse::response($data, 'backoffice.invoice.index');
    }

    public function markAsPaid(Request $request, $id)
    {
        $data = $this->service->markAsPaid($id, [
            'paid_amount' => $request->input('paid_amount'),
            'payment_method' => $request->input('payment_method'),
            'payment_reference' => $request->input('payment_reference'),
        ]);
        return WebResponse::response($data, 'backoffice.invoice.index');
    }

    public function cancel($id)
    {
        $data = $this->service->cancel($id);
        return WebResponse::response($data, 'backoffice.invoice.index');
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

    private function getProjectOptions(): array
    {
        $projects = $this->projectService->all(
            allowedFilters: [],
            allowedSorts: [],
            withPaginate: false,
        );
        return collect($projects)->map(fn ($p) => [
            'id' => $p->id,
            'name' => $p->name,
            'code' => $p->code,
            'client_id' => $p->client_id,
        ])->all();
    }

    private function getBankDefaults(): array
    {
        return [
            'bank_name' => Setting::where('key', 'bank_name')->value('value') ?? '',
            'bank_account_name' => Setting::where('key', 'bank_account_name')->value('value') ?? '',
            'bank_account_number' => Setting::where('key', 'bank_account_number')->value('value') ?? '',
        ];
    }
}
