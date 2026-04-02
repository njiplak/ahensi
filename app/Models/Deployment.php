<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Deployment extends Model
{
    protected $fillable = [
        'project_id',
        'environment',
        'url',
        'status',
        'deployed_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'deployed_at' => 'datetime',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function checklistItems(): HasMany
    {
        return $this->hasMany(DeploymentChecklistItem::class)->orderBy('sort_order');
    }
}
