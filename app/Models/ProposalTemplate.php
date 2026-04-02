<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProposalTemplate extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'description',
        'category',
        'terms',
        'notes',
        'discount_type',
        'discount_value',
        'tax_rate',
        'created_by',
    ];

    protected $appends = ['subtotal', 'total_estimated_hours'];

    protected function casts(): array
    {
        return [
            'discount_value' => 'decimal:2',
            'tax_rate' => 'decimal:2',
        ];
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function items(): HasMany
    {
        return $this->hasMany(ProposalTemplateItem::class)->orderBy('sort_order');
    }

    public function getSubtotalAttribute(): float
    {
        return $this->items->sum(fn ($item) => $item->quantity * $item->unit_price);
    }

    public function getTotalEstimatedHoursAttribute(): float
    {
        return $this->items->sum(fn ($item) => (float) ($item->estimated_hours ?? 0));
    }
}
