<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProjectTemplate extends Model
{
    protected $fillable = [
        'name',
        'description',
        'type',
        'estimated_hours',
    ];

    protected function casts(): array
    {
        return [
            'estimated_hours' => 'decimal:2',
        ];
    }

    public function milestones(): HasMany
    {
        return $this->hasMany(ProjectTemplateMilestone::class)->orderBy('sort_order');
    }
}
