<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TaskTemplateItem extends Model
{
    protected $fillable = [
        'task_template_id',
        'name',
        'description',
        'priority',
        'estimated_hours',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'estimated_hours' => 'decimal:2',
        ];
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(TaskTemplate::class, 'task_template_id');
    }
}
