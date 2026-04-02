<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RecurringTaskSchedule extends Model
{
    protected $fillable = [
        'project_id',
        'milestone_id',
        'name',
        'description',
        'priority',
        'estimated_hours',
        'frequency',
        'next_run_at',
        'last_generated_at',
        'generated_count',
        'is_active',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'estimated_hours' => 'decimal:2',
            'next_run_at' => 'date',
            'last_generated_at' => 'date',
            'is_active' => 'boolean',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function milestone(): BelongsTo
    {
        return $this->belongsTo(Milestone::class);
    }
}
