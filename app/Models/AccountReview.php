<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AccountReview extends Model
{
    protected $fillable = [
        'client_id',
        'template_id',
        'user_id',
        'period',
        'content',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'content' => 'array',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(AccountReviewTemplate::class, 'template_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
