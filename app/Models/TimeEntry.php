<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TimeEntry extends Model
{
    use HasFactory;

    protected $fillable = [
        'task_id',
        'project_id',
        'user_id',
        'description',
        'duration_minutes',
        'is_billable',
        'billable_rate',
        'is_running',
        'started_at',
        'stopped_at',
        'date',
        'invoice_id',
    ];

    protected function casts(): array
    {
        return [
            'duration_minutes' => 'integer',
            'is_billable' => 'boolean',
            'billable_rate' => 'decimal:2',
            'is_running' => 'boolean',
            'started_at' => 'datetime',
            'stopped_at' => 'datetime',
            'date' => 'date',
        ];
    }

    public function task(): BelongsTo
    {
        return $this->belongsTo(Task::class);
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class);
    }

    public function isBilled(): bool
    {
        return $this->invoice_id !== null;
    }
}
