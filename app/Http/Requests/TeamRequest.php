<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class TeamRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $isUpdate = $this->route('id') !== null;

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($this->route('id'))],
            'password' => $isUpdate
                ? ['nullable', 'string', Password::min(8)]
                : ['required', 'string', Password::min(8), 'confirmed'],
            'password_confirmation' => $isUpdate ? ['nullable'] : ['required'],
            'job_title' => ['nullable', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'hourly_cost_rate' => ['nullable', 'numeric', 'min:0', 'max:99999999.99'],
            'billable_rate' => ['nullable', 'numeric', 'min:0', 'max:99999999.99'],
            'employment_type' => ['required', 'string', Rule::in(['full_time', 'part_time', 'contract', 'freelance'])],
            'capacity_hours_per_week' => ['required', 'integer', 'min:0', 'max:168'],
            'status' => ['required', 'string', Rule::in(['active', 'inactive'])],
            'joined_at' => ['nullable', 'date'],
            'role' => ['required', 'string', 'exists:roles,name'],
        ];
    }
}
