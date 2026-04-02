<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Referral extends Model
{
    protected $fillable = [
        'referrer_client_id',
        'referred_client_id',
        'referred_lead_id',
        'referred_name',
        'status',
        'reward_notes',
        'notes',
        'created_by',
    ];

    public function referrer(): BelongsTo
    {
        return $this->belongsTo(Client::class, 'referrer_client_id');
    }

    public function referredClient(): BelongsTo
    {
        return $this->belongsTo(Client::class, 'referred_client_id');
    }

    public function referredLead(): BelongsTo
    {
        return $this->belongsTo(Lead::class, 'referred_lead_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
