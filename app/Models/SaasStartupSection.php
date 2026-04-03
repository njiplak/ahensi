<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SaasStartupSection extends Model
{
    use HasFactory;

    protected $fillable = [
        'saas_startup_id',
        'section',
        'content',
        'status',
        'notes',
        'feedback',
        'analyzed_at',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'content' => 'array',
            'feedback' => 'array',
            'analyzed_at' => 'datetime',
            'completed_at' => 'datetime',
        ];
    }

    public const STATUSES = [
        'not_started',
        'in_progress',
        'completed',
    ];

    public function startup(): BelongsTo
    {
        return $this->belongsTo(SaasStartup::class, 'saas_startup_id');
    }

    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }

    public function hasContent(): bool
    {
        if (is_null($this->content)) {
            return false;
        }

        return collect($this->content)->filter(fn ($v) => !is_null($v) && $v !== '')->isNotEmpty();
    }
}
