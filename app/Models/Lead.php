<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Lead extends Model
{
    use HasFactory;

    public const STALE_THRESHOLDS = [
        'inquiry' => 3,
        'qualified' => 5,
        'proposal_sent' => 7,
        'negotiating' => 10,
    ];

    public const WON_REASONS = [
        'referral_trust',
        'portfolio_fit',
        'price_competitive',
        'relationship',
        'technical_expertise',
        'other',
    ];

    public const LOST_REASONS = [
        'price_too_high',
        'chose_competitor',
        'went_cold',
        'scope_mismatch',
        'timing',
        'budget_cut',
        'other',
    ];

    protected $fillable = [
        'code',
        'company_name',
        'contact_name',
        'contact_role',
        'email',
        'phone',
        'website',
        'industry',
        'source',
        'status',
        'won_reason',
        'lost_reason',
        'reason_note',
        'estimated_value',
        'currency',
        'notes',
        'assigned_to',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'estimated_value' => 'decimal:2',
        ];
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function activities(): HasMany
    {
        return $this->hasMany(LeadActivity::class)->orderByDesc('created_at');
    }

    public function contacts(): HasMany
    {
        return $this->hasMany(LeadContact::class)->orderByDesc('is_primary');
    }

    public function followUps(): HasMany
    {
        return $this->hasMany(LeadFollowUp::class)->orderBy('due_date');
    }

    public function staleDays(): ?int
    {
        if (in_array($this->status, ['won', 'lost'])) {
            return null;
        }

        $lastActivity = $this->activities()->max('created_at');
        $lastTouch = $lastActivity
            ? max(strtotime($lastActivity), strtotime($this->updated_at))
            : strtotime($this->updated_at);

        return (int) floor((time() - $lastTouch) / 86400);
    }

    public function staleLevel(): ?string
    {
        $days = $this->staleDays();
        if ($days === null) {
            return null;
        }

        $threshold = self::STALE_THRESHOLDS[$this->status] ?? null;
        if ($threshold === null) {
            return null;
        }

        if ($days >= $threshold) {
            return 'stale';
        }

        if ($days >= $threshold - 1) {
            return 'warning';
        }

        return null;
    }
}
