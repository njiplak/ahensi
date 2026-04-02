<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Contract extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'client_id',
        'proposal_id',
        'project_id',
        'token',
        'title',
        'scope',
        'deliverables',
        'timeline',
        'payment_terms',
        'total_value',
        'status',
        'start_date',
        'end_date',
        'sent_at',
        'viewed_at',
        'signed_at',
        'signed_by',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'total_value' => 'decimal:2',
            'start_date' => 'date',
            'end_date' => 'date',
            'sent_at' => 'datetime',
            'viewed_at' => 'datetime',
            'signed_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Contract $contract) {
            if (empty($contract->token)) {
                $contract->token = Str::random(64);
            }
        });
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function proposal(): BelongsTo
    {
        return $this->belongsTo(Proposal::class);
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
