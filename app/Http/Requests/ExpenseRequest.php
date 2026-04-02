<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_id' => ['nullable', 'exists:projects,id'],
            'client_id' => ['nullable', 'exists:clients,id'],
            'category' => ['required', 'string', Rule::in(['vendor', 'software', 'hosting', 'stock_asset', 'marketing', 'operational', 'other'])],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'amount' => ['required', 'numeric', 'min:0'],
            'date' => ['required', 'date'],
            'is_billable' => ['boolean'],
            'vendor_name' => ['nullable', 'string', 'max:255'],
            'payment_method' => ['nullable', 'string', Rule::in(['bank_transfer', 'cash', 'credit_card', 'e_wallet', 'other'])],
            'payment_reference' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
