<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class AccountReviewTemplate extends Model
{
    protected $fillable = [
        'name',
        'description',
        'sections',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'sections' => 'array',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(AccountReview::class, 'template_id');
    }
}
