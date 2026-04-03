<?php

namespace App\Http\Requests;

use App\Models\SaasStartup;
use App\Models\SaasStartupSection;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaasStartupSectionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'section' => ['required', 'string', Rule::in(SaasStartup::SECTION_KEYS)],
            'content' => ['required', 'array'],
            'content.*' => ['nullable', 'string', 'max:5000'],
            'status' => ['required', 'string', Rule::in(SaasStartupSection::STATUSES)],
        ];
    }
}
