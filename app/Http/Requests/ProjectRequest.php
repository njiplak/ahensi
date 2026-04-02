<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProjectRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'code' => ['required', 'string', 'max:20', Rule::unique('projects')->ignore($this->route('id'))],
            'client_id' => ['required', 'exists:clients,id'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'type' => ['required', 'string', Rule::in(['fixed_price', 'hourly', 'retainer'])],
            'status' => ['required', 'string', Rule::in(['draft', 'active', 'on_hold', 'completed', 'cancelled'])],
            'priority' => ['required', 'string', Rule::in(['low', 'medium', 'high', 'urgent'])],
            'budget_amount' => ['nullable', 'numeric', 'min:0'],
            'hourly_rate' => ['nullable', 'numeric', 'min:0'],
            'estimated_hours' => ['nullable', 'numeric', 'min:0'],
            'retainer_monthly_amount' => ['nullable', 'numeric', 'min:0'],
            'retainer_hours_bank' => ['nullable', 'numeric', 'min:0'],
            'retainer_rollover_enabled' => ['nullable', 'boolean'],
            'retainer_max_rollover_hours' => ['nullable', 'numeric', 'min:0'],
            'start_date' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'proposal_id' => ['nullable', 'exists:proposals,id'],
            'milestones' => ['nullable', 'array'],
            'milestones.*.name' => ['required_with:milestones', 'string', 'max:255'],
            'milestones.*.description' => ['nullable', 'string'],
            'milestones.*.amount' => ['nullable', 'numeric', 'min:0'],
            'milestones.*.sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
