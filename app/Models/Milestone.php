<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
class Milestone extends Model
{
    use HasFactory;

    protected $fillable = [
        'project_id',
        'name',
        'description',
        'amount',
        'status',
        'sort_order',
        'start_date',
        'due_date',
        'completed_at',
        'approved_at',
        'revision_requested_at',
        'approved_by',
        'revision_count',
        'invoice_id',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'start_date' => 'date',
            'due_date' => 'date',
            'completed_at' => 'datetime',
            'approved_at' => 'datetime',
            'revision_requested_at' => 'datetime',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function invoice(): BelongsTo
    {
        return $this->belongsTo(Invoice::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class)->orderBy('sort_order');
    }

    public function clientComments(): HasMany
    {
        return $this->hasMany(ClientComment::class)->orderBy('created_at', 'asc');
    }

    public function isBilled(): bool
    {
        return $this->invoice_id !== null;
    }
}
