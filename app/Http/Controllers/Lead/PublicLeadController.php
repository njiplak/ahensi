<?php

namespace App\Http\Controllers\Lead;

use App\Http\Controllers\Controller;
use App\Models\Lead;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PublicLeadController extends Controller
{
    public function show()
    {
        return Inertia::render('lead/public');
    }

    public function store(Request $request)
    {
        $request->validate([
            'company_name' => ['required', 'string', 'max:255'],
            'contact_name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'industry' => ['nullable', 'string', 'max:255'],
            'estimated_value' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:5000'],
            'source' => ['nullable', 'string'],
        ]);

        $lastLead = Lead::orderByDesc('id')->first();
        $nextNumber = $lastLead ? ((int) filter_var($lastLead->code, FILTER_SANITIZE_NUMBER_INT) + 1) : 1;
        $code = 'LD-' . str_pad($nextNumber, 4, '0', STR_PAD_LEFT);

        Lead::create([
            'code' => $code,
            'company_name' => $request->company_name,
            'contact_name' => $request->contact_name,
            'email' => $request->email,
            'phone' => $request->phone,
            'industry' => $request->industry,
            'estimated_value' => $request->estimated_value,
            'notes' => $request->notes,
            'source' => $request->source ?? 'organic',
            'status' => 'inquiry',
        ]);

        return back()->with('success', true);
    }
}
