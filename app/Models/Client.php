<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Client extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'type',
        'name',
        'industry',
        'email',
        'phone',
        'website',
        'address',
        'city',
        'contact_person',
        'contact_role',
        'notes',
        'status',
        'revenue_tier',
        'engagement_level',
        're_engagement_sent_at',
        'portal_token',
        'acquired_at',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'acquired_at' => 'date',
            're_engagement_sent_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Client $client) {
            if (empty($client->portal_token)) {
                $client->portal_token = Str::random(64);
            }
        });
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function projects(): HasMany
    {
        return $this->hasMany(Project::class);
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    public function proposals(): HasMany
    {
        return $this->hasMany(Proposal::class);
    }

    public function clientComments(): HasMany
    {
        return $this->hasMany(ClientComment::class);
    }

    public function onboardingItems(): HasMany
    {
        return $this->hasMany(OnboardingItem::class)->orderBy('sort_order');
    }

    public function surveys(): HasMany
    {
        return $this->hasMany(ClientSurvey::class);
    }

    public function communications(): HasMany
    {
        return $this->hasMany(ClientCommunication::class)->orderByDesc('occurred_at');
    }

    public function upsellOpportunities(): HasMany
    {
        return $this->hasMany(UpsellOpportunity::class)->orderByDesc('created_at');
    }

    public function referralsGiven(): HasMany
    {
        return $this->hasMany(Referral::class, 'referrer_client_id')->orderByDesc('created_at');
    }

    public function accountReviews(): HasMany
    {
        return $this->hasMany(AccountReview::class)->orderByDesc('created_at');
    }
}
