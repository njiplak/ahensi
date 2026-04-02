<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RetainerPeriod extends Model
{
    protected $fillable = [
        'project_id',
        'period_start',
        'period_end',
        'hours_bank',
        'hours_rollover',
        'status',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'period_start' => 'date',
            'period_end' => 'date',
            'hours_bank' => 'decimal:2',
            'hours_rollover' => 'decimal:2',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
