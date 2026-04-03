<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Project extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'client_id',
        'proposal_id',
        'name',
        'description',
        'type',
        'status',
        'priority',
        'budget_amount',
        'hourly_rate',
        'estimated_hours',
        'retainer_monthly_amount',
        'retainer_hours_bank',
        'retainer_rollover_enabled',
        'retainer_max_rollover_hours',
        'start_date',
        'due_date',
        'completed_at',
        'signed_off_at',
        'signed_off_by',
        'renewal_alerted_at',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'budget_amount' => 'decimal:2',
            'hourly_rate' => 'decimal:2',
            'estimated_hours' => 'decimal:2',
            'retainer_monthly_amount' => 'decimal:2',
            'retainer_hours_bank' => 'decimal:2',
            'retainer_rollover_enabled' => 'boolean',
            'retainer_max_rollover_hours' => 'decimal:2',
            'start_date' => 'date',
            'due_date' => 'date',
            'completed_at' => 'datetime',
            'signed_off_at' => 'datetime',
            'renewal_alerted_at' => 'datetime',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function proposal(): BelongsTo
    {
        return $this->belongsTo(Proposal::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'project_members')
            ->withPivot('role', 'hourly_rate', 'planned_hours_per_week', 'joined_at')
            ->withTimestamps();
    }

    public function projectMembers(): HasMany
    {
        return $this->hasMany(ProjectMember::class);
    }

    public function milestones(): HasMany
    {
        return $this->hasMany(Milestone::class)->orderBy('sort_order');
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function timeEntries(): HasMany
    {
        return $this->hasMany(TimeEntry::class);
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    public function expenses(): HasMany
    {
        return $this->hasMany(Expense::class);
    }

    public function brief(): HasOne
    {
        return $this->hasOne(ProjectBrief::class);
    }

    public function handoffItems(): HasMany
    {
        return $this->hasMany(HandoffItem::class)->orderBy('sort_order');
    }

    public function deployments(): HasMany
    {
        return $this->hasMany(Deployment::class);
    }

    public function retainerPeriods(): HasMany
    {
        return $this->hasMany(RetainerPeriod::class)->orderByDesc('period_start');
    }

    public function statuses(): HasMany
    {
        return $this->hasMany(ProjectStatus::class)->orderBy('position');
    }
}
