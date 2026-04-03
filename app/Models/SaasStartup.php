<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SaasStartup extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'name',
        'description',
        'status',
        'current_section',
        'overall_feedback',
        'analyzed_at',
        'lead_id',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'overall_feedback' => 'array',
            'analyzed_at' => 'datetime',
        ];
    }

    public const STATUSES = [
        'idea',
        'validating',
        'building',
        'launched',
        'growing',
        'paused',
        'stopped',
    ];

    public const SECTION_KEYS = [
        'idea',
        'problem',
        'target_audience',
        'current_solutions',
        'value_proposition',
        'validation',
        'landing_page_offer',
        'market_response',
        'early_users',
        'mvp_scope',
        'product_build',
        'proof_results',
        'first_customers',
        'growth',
        'decision',
    ];

    public const PHASES = [
        'discovery' => ['idea', 'problem', 'target_audience', 'current_solutions', 'value_proposition', 'validation'],
        'market_test' => ['landing_page_offer', 'market_response', 'early_users'],
        'build_and_scale' => ['mvp_scope', 'product_build', 'proof_results', 'first_customers', 'growth', 'decision'],
    ];

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function sections(): HasMany
    {
        $cases = collect(self::SECTION_KEYS)
            ->map(fn (string $key, int $i) => "WHEN '{$key}' THEN {$i}")
            ->implode(' ');

        return $this->hasMany(SaasStartupSection::class)
            ->orderByRaw("CASE section {$cases} END");
    }

    public function section(string $key): ?SaasStartupSection
    {
        return $this->sections->firstWhere('section', $key);
    }

    public function completionPercentage(): int
    {
        $total = count(self::SECTION_KEYS);
        $completed = $this->sections->where('status', 'completed')->count();

        return $total > 0 ? (int) round(($completed / $total) * 100) : 0;
    }

    public function currentPhase(): string
    {
        foreach (self::PHASES as $phase => $sections) {
            if (in_array($this->current_section, $sections)) {
                return $phase;
            }
        }

        return 'discovery';
    }
}
