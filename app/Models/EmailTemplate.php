<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EmailTemplate extends Model
{
    public const CATEGORIES = [
        'intro',
        'follow_up',
        'proposal',
        'closing',
        're_engagement',
        'general',
    ];

    public const MERGE_FIELDS = [
        '{company}',
        '{contact}',
        '{value}',
        '{currency}',
        '{source}',
        '{industry}',
    ];

    protected $fillable = [
        'name',
        'category',
        'subject',
        'body',
        'is_active',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function merge(Lead $lead): array
    {
        $replacements = [
            '{company}' => $lead->company_name ?? '',
            '{contact}' => $lead->contact_name ?? '',
            '{value}' => $lead->estimated_value
                ? number_format((float) $lead->estimated_value, 0, '.', ',')
                : '',
            '{currency}' => $lead->currency ?? 'IDR',
            '{source}' => $lead->source ? ucwords(str_replace('_', ' ', $lead->source)) : '',
            '{industry}' => $lead->industry ?? '',
        ];

        return [
            'subject' => str_replace(array_keys($replacements), array_values($replacements), $this->subject),
            'body' => str_replace(array_keys($replacements), array_values($replacements), $this->body),
        ];
    }
}
