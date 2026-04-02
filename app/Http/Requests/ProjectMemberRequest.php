<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ProjectMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $isUpdate = $this->isMethod('PUT') || $this->isMethod('PATCH');

        return [
            'user_id' => [$isUpdate ? 'sometimes' : 'required', 'exists:users,id'],
            'role' => ['required', 'string', 'in:lead,member,reviewer'],
            'hourly_rate' => ['nullable', 'numeric', 'min:0'],
            'planned_hours_per_week' => ['nullable', 'numeric', 'min:0', 'max:168'],
        ];
    }
}
