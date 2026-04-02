<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProposalTemplateItem extends Model
{
    protected $fillable = [
        'proposal_template_id',
        'service_id',
        'title',
        'description',
        'quantity',
        'unit',
        'unit_price',
        'estimated_hours',
        'cost_rate',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'decimal:2',
            'unit_price' => 'decimal:2',
            'estimated_hours' => 'decimal:2',
            'cost_rate' => 'decimal:2',
        ];
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(ProposalTemplate::class, 'proposal_template_id');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }
}
