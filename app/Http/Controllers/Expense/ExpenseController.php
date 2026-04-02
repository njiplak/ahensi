<?php

namespace App\Http\Controllers\Expense;

use App\Contract\Client\ClientContract;
use App\Contract\Expense\ExpenseContract;
use App\Contract\Project\ProjectContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\ExpenseRequest;
use App\Utils\WebResponse;
use Illuminate\Support\Facades\Request;
use Inertia\Inertia;

class ExpenseController extends Controller
{
    protected ExpenseContract $service;
    protected ClientContract $clientService;
    protected ProjectContract $projectService;

    public function __construct(
        ExpenseContract $service,
        ClientContract $clientService,
        ProjectContract $projectService,
    ) {
        $this->service = $service;
        $this->clientService = $clientService;
        $this->projectService = $projectService;
    }

    public function index()
    {
        return Inertia::render(component: 'expense/index');
    }

    public function fetch()
    {
        $data = $this->service->all(
            allowedFilters: ['title', 'category', 'project_id', 'client_id', 'is_billable'],
            allowedSorts: ['title', 'amount', 'date', 'category', 'created_at'],
            withPaginate: true,
            perPage: request()->get('per_page', 10)
        );
        return response()->json($data);
    }

    public function create()
    {
        return Inertia::render('expense/form', [
            'clients' => $this->getClientOptions(),
            'projects' => $this->getProjectOptions(),
        ]);
    }

    public function store(ExpenseRequest $request)
    {
        $payloads = $request->validated();
        $payloads['created_by'] = auth()->id();
        $data = $this->service->create($payloads);
        return WebResponse::response($data, 'backoffice.expense.index');
    }

    public function show($id)
    {
        $data = $this->service->find($id);
        return Inertia::render('expense/form', [
            'expense' => $data,
            'clients' => $this->getClientOptions(),
            'projects' => $this->getProjectOptions(),
        ]);
    }

    public function update(ExpenseRequest $request, $id)
    {
        $data = $this->service->update($id, $request->validated());
        return WebResponse::response($data, 'backoffice.expense.index');
    }

    public function destroy($id)
    {
        $data = $this->service->destroy($id);
        return WebResponse::response($data, 'backoffice.expense.index');
    }

    public function destroy_bulk(Request $request)
    {
        $data = $this->service->bulkDeleteByIds($request->ids ?? []);
        return WebResponse::response($data, 'backoffice.expense.index');
    }

    private function getClientOptions(): array
    {
        $clients = $this->clientService->all(allowedFilters: [], allowedSorts: [], withPaginate: false);
        return collect($clients)->map(fn ($c) => ['id' => $c->id, 'name' => $c->name])->all();
    }

    private function getProjectOptions(): array
    {
        $projects = $this->projectService->all(allowedFilters: [], allowedSorts: [], withPaginate: false);
        return collect($projects)->map(fn ($p) => ['id' => $p->id, 'name' => $p->name, 'code' => $p->code, 'client_id' => $p->client_id])->all();
    }
}
