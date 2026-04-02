<?php

namespace App\Http\Controllers\Service;

use App\Contract\Service\ServiceContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\ServiceRequest;
use App\Utils\WebResponse;
use Illuminate\Support\Facades\Request;
use Inertia\Inertia;

class ServiceController extends Controller
{
    protected ServiceContract $service;

    public function __construct(ServiceContract $service)
    {
        $this->service = $service;
    }

    public function index()
    {
        return Inertia::render(component: 'service/index');
    }

    public function fetch()
    {
        $data = $this->service->all(
            allowedFilters: ['name', 'category', 'status'],
            allowedSorts: ['name', 'base_price', 'sort_order', 'created_at'],
            withPaginate: true,
            perPage: request()->get('per_page', 10)
        );
        return response()->json($data);
    }

    public function create()
    {
        return Inertia::render('service/form');
    }

    public function store(ServiceRequest $request)
    {
        $data = $this->service->create($request->validated());
        return WebResponse::response($data, 'backoffice.service.index');
    }

    public function show($id)
    {
        $data = $this->service->find($id);
        return Inertia::render('service/form', [
            'service' => $data,
        ]);
    }

    public function update(ServiceRequest $request, $id)
    {
        $data = $this->service->update($id, $request->validated());
        return WebResponse::response($data, 'backoffice.service.index');
    }

    public function destroy($id)
    {
        $data = $this->service->destroy($id);
        return WebResponse::response($data, 'backoffice.service.index');
    }

    public function destroy_bulk(Request $request)
    {
        $data = $this->service->bulkDeleteByIds($request->ids ?? []);
        return WebResponse::response($data, 'backoffice.service.index');
    }
}
