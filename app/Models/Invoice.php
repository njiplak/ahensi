<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Invoice extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'client_id',
        'project_id',
        'proposal_id',
        'token',
        'title',
        'summary',
        'status',
        'issue_date',
        'due_date',
        'sent_at',
        'viewed_at',
        'paid_at',
        'paid_amount',
        'payment_method',
        'payment_reference',
        'discount_type',
        'discount_value',
        'tax_rate',
        'bank_name',
        'bank_account_name',
        'bank_account_number',
        'notes',
        'reminder_sent_at',
        'created_by',
    ];

    protected $appends = ['subtotal', 'discount_amount', 'tax_amount', 'total', 'is_overdue'];

    protected function casts(): array
    {
        return [
            'issue_date' => 'date',
            'due_date' => 'date',
            'sent_at' => 'datetime',
            'viewed_at' => 'datetime',
            'paid_at' => 'datetime',
            'paid_amount' => 'decimal:2',
            'discount_value' => 'decimal:2',
            'tax_rate' => 'decimal:2',
            'reminder_sent_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Invoice $invoice) {
            if (empty($invoice->token)) {
                $invoice->token = Str::random(64);
            }
        });
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function proposal(): BelongsTo
    {
        return $this->belongsTo(Proposal::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(InvoiceItem::class)->orderBy('sort_order');
    }

    public function billedTimeEntries(): HasMany
    {
        return $this->hasMany(TimeEntry::class);
    }

    public function billedMilestones(): HasMany
    {
        return $this->hasMany(Milestone::class);
    }

    public function billedExpenses(): HasMany
    {
        return $this->hasMany(Expense::class);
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

    public function getIsOverdueAttribute(): bool
    {
        if (in_array($this->status, ['paid', 'cancelled'])) {
            return false;
        }

        return $this->due_date && $this->due_date->isPast();
    }
}
