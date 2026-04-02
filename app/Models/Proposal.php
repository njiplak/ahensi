<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;

class Proposal extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'client_id',
        'lead_id',
        'token',
        'title',
        'summary',
        'status',
        'valid_until',
        'terms',
        'notes',
        'discount_type',
        'discount_value',
        'tax_rate',
        'sent_at',
        'viewed_at',
        'accepted_at',
        'rejected_at',
        'rejection_reason',
        'currency',
        'created_by',
    ];

    protected $appends = ['subtotal', 'discount_amount', 'tax_amount', 'total', 'total_estimated_hours', 'total_estimated_cost', 'estimated_margin', 'estimated_margin_percentage'];

    protected function casts(): array
    {
        return [
            'valid_until' => 'date',
            'discount_value' => 'decimal:2',
            'tax_rate' => 'decimal:2',
            'sent_at' => 'datetime',
            'viewed_at' => 'datetime',
            'accepted_at' => 'datetime',
            'rejected_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Proposal $proposal) {
            if (empty($proposal->token)) {
                $proposal->token = Str::random(64);
            }
        });
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function project(): HasOne
    {
        return $this->hasOne(Project::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(ProposalItem::class)->orderBy('sort_order');
    }

    public function versions(): HasMany
    {
        return $this->hasMany(ProposalVersion::class)->orderByDesc('version');
    }

    public function getSubtotalAttribute(): float
    {
        return $this->items->sum(fn ($item) => $item->quantity * $item->unit_price);
    }

    public function getDiscountAmountAttribute(): float
    {
        $subtotal = $this->subtotal;

        return match ($this->discount_type) {
            'fixed' => (float) $this->discount_value,
            'percentage' => $subtotal * (float) $this->discount_value / 100,
            default => 0,
        };
    }

    public function getTaxAmountAttribute(): float
    {
        return ($this->subtotal - $this->discount_amount) * (float) $this->tax_rate / 100;
    }

    public function getTotalAttribute(): float
    {
        return $this->subtotal - $this->discount_amount + $this->tax_amount;
    }

    public function getTotalEstimatedHoursAttribute(): float
    {
        return $this->items->sum(fn ($item) => (float) ($item->estimated_hours ?? 0));
    }

    public function getTotalEstimatedCostAttribute(): float
    {
        return $this->items->sum(fn ($item) => (float) ($item->estimated_hours ?? 0) * (float) ($item->cost_rate ?? 0));
    }

    public function getEstimatedMarginAttribute(): float
    {
        return $this->total - $this->total_estimated_cost;
    }

    public function getEstimatedMarginPercentageAttribute(): float
    {
        $total = $this->total;
        if ($total <= 0) {
            return 0;
        }

        return round($this->estimated_margin / $total * 100, 1);
    }
}
