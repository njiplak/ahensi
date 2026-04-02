<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class InvoiceGenerateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'project_id' => ['required', 'exists:projects,id'],
            'type' => ['required', Rule::in(['time_entries', 'milestones', 'retainer'])],

            // Time entries
            'date_from' => ['required_if:type,time_entries', 'nullable', 'date'],
            'date_to' => ['required_if:type,time_entries', 'nullable', 'date', 'after_or_equal:date_from'],
            'group_by' => ['required_if:type,time_entries', 'nullable', Rule::in(['user', 'task'])],
            'time_entry_ids' => ['nullable', 'array'],
            'time_entry_ids.*' => ['exists:time_entries,id'],

            // Milestones
            'milestone_ids' => ['required_if:type,milestones', 'nullable', 'array', 'min:1'],
            'milestone_ids.*' => ['exists:milestones,id'],

            // Retainer
            'billing_month' => ['required_if:type,retainer', 'nullable', 'date'],

            // Expenses (shared across all types)
            'expense_ids' => ['nullable', 'array'],
            'expense_ids.*' => ['exists:expenses,id'],

            // Invoice header fields
            'code' => ['required', 'string', 'max:30', Rule::unique('invoices')],
            'title' => ['required', 'string', 'max:255'],
            'issue_date' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date'],
            'discount_type' => ['required', Rule::in(['none', 'fixed', 'percentage'])],
            'discount_value' => ['nullable', 'numeric', 'min:0'],
            'tax_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'bank_name' => ['nullable', 'string', 'max:255'],
            'bank_account_name' => ['nullable', 'string', 'max:255'],
            'bank_account_number' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
