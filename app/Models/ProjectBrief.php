<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectBrief extends Model
{
    protected $fillable = [
        'project_id',
        'objectives',
        'target_audience',
        'brand_guidelines',
        'reference_links',
        'notes',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
