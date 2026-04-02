<?php

namespace App\Contract\Billing;

use App\Models\TimeEntry;
use Illuminate\Support\Collection;

interface BillingContract
{
    public function resolveRate(TimeEntry $timeEntry): float;

    public function previewFromTimeEntries(int $projectId, string $dateFrom, string $dateTo, string $groupBy = 'user'): array;

    public function previewFromMilestones(int $projectId, array $milestoneIds): array;

    public function previewRetainer(int $projectId, string $billingMonth): array;

    public function getUnbilledExpenses(int $projectId): Collection;
}
