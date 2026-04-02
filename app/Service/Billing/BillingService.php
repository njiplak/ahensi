<?php

namespace App\Service\Billing;

use App\Contract\Billing\BillingContract;
use App\Models\Expense;
use App\Models\Milestone;
use App\Models\Project;
use App\Models\ProjectMember;
use App\Models\Setting;
use App\Models\TimeEntry;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Collection;

class BillingService implements BillingContract
{
    /**
     * Resolve the billable rate for a time entry.
     *
     * Priority: ProjectMember.hourly_rate → User.billable_rate → Project.hourly_rate → 0.00
     */
    public function resolveRate(TimeEntry $timeEntry): float
    {
        $memberRate = ProjectMember::where('project_id', $timeEntry->project_id)
            ->where('user_id', $timeEntry->user_id)
            ->whereNotNull('hourly_rate')
            ->value('hourly_rate');

        if ($memberRate !== null) {
            return (float) $memberRate;
        }

        $userRate = User::where('id', $timeEntry->user_id)
            ->whereNotNull('billable_rate')
            ->value('billable_rate');

        if ($userRate !== null) {
            return (float) $userRate;
        }

        $projectRate = Project::where('id', $timeEntry->project_id)
            ->whereNotNull('hourly_rate')
            ->value('hourly_rate');

        if ($projectRate !== null) {
            return (float) $projectRate;
        }

        return 0.00;
    }

    /**
     * Preview invoice line items generated from billable time entries.
     */
    public function previewFromTimeEntries(int $projectId, string $dateFrom, string $dateTo, string $groupBy = 'user'): array
    {
        $project = Project::with('client')->findOrFail($projectId);

        $entries = TimeEntry::where('project_id', $projectId)
            ->where('is_billable', true)
            ->where('is_running', false)
            ->whereNull('invoice_id')
            ->whereBetween('date', [$dateFrom, $dateTo])
            ->with(['user', 'task'])
            ->get();

        if ($entries->isEmpty()) {
            return [
                'payloads' => $this->buildInvoicePayloads($project),
                'items' => [],
                'time_entry_ids' => [],
                'warnings' => [],
            ];
        }

        $items = [];
        $warnings = [];

        if ($groupBy === 'user') {
            $grouped = $entries->groupBy('user_id');

            foreach ($grouped as $userId => $userEntries) {
                $user = $userEntries->first()->user;
                $totalMinutes = $userEntries->sum('duration_minutes');
                $hours = round($totalMinutes / 60, 2);

                $rate = $this->resolveRate($userEntries->first());

                if ($rate <= 0) {
                    $warnings[] = "No billable rate configured for {$user->name}. Line item will have zero amount.";
                }

                $items[] = [
                    'title' => $user->name,
                    'description' => sprintf(
                        '%.2f hours billable work (%s - %s)',
                        $hours,
                        Carbon::parse($dateFrom)->format('d M Y'),
                        Carbon::parse($dateTo)->format('d M Y'),
                    ),
                    'quantity' => $hours,
                    'unit' => 'hour',
                    'unit_price' => $rate,
                ];
            }
        } else {
            $grouped = $entries->groupBy('task_id');

            foreach ($grouped as $taskId => $taskEntries) {
                $task = $taskEntries->first()->task;
                $totalMinutes = $taskEntries->sum('duration_minutes');
                $hours = round($totalMinutes / 60, 2);

                // For task grouping, compute weighted total from each entry's resolved rate
                $totalAmount = 0;
                foreach ($taskEntries as $entry) {
                    $entryHours = round($entry->duration_minutes / 60, 2);
                    $entryRate = $this->resolveRate($entry);
                    $totalAmount += $entryHours * $entryRate;
                }

                $effectiveRate = $hours > 0 ? round($totalAmount / $hours, 2) : 0;

                if ($effectiveRate <= 0) {
                    $taskName = $task ? $task->name : "Task #{$taskId}";
                    $warnings[] = "No billable rate resolved for entries in '{$taskName}'. Line item will have zero amount.";
                }

                $items[] = [
                    'title' => $task ? $task->name : "Task #{$taskId}",
                    'description' => sprintf('%.2f hours', $hours),
                    'quantity' => $hours,
                    'unit' => 'hour',
                    'unit_price' => $effectiveRate,
                ];
            }
        }

        return [
            'payloads' => $this->buildInvoicePayloads($project, sprintf(
                'Invoice — %s (%s - %s)',
                $project->name,
                Carbon::parse($dateFrom)->format('d M Y'),
                Carbon::parse($dateTo)->format('d M Y'),
            )),
            'items' => $items,
            'time_entry_ids' => $entries->pluck('id')->all(),
            'warnings' => $warnings,
        ];
    }

    /**
     * Preview invoice line items generated from milestones.
     */
    public function previewFromMilestones(int $projectId, array $milestoneIds): array
    {
        $project = Project::with('client')->findOrFail($projectId);

        $milestones = Milestone::where('project_id', $projectId)
            ->whereIn('id', $milestoneIds)
            ->whereNotNull('amount')
            ->where('amount', '>', 0)
            ->whereNull('invoice_id')
            ->orderBy('sort_order')
            ->get();

        $items = [];
        foreach ($milestones as $milestone) {
            $items[] = [
                'title' => $milestone->name,
                'description' => $milestone->description,
                'quantity' => 1,
                'unit' => 'project',
                'unit_price' => (float) $milestone->amount,
            ];
        }

        return [
            'payloads' => $this->buildInvoicePayloads($project, "Invoice — {$project->name}"),
            'items' => $items,
            'milestone_ids' => $milestones->pluck('id')->all(),
            'warnings' => [],
        ];
    }

    /**
     * Preview a retainer invoice for a given billing month.
     */
    public function previewRetainer(int $projectId, string $billingMonth): array
    {
        $project = Project::with('client')->findOrFail($projectId);

        $monthStart = Carbon::parse($billingMonth)->startOfMonth();
        $monthEnd = Carbon::parse($billingMonth)->endOfMonth();
        $monthLabel = $monthStart->format('F Y');

        $items = [];
        $warnings = [];
        $totalMinutes = 0;
        $overageHours = 0;

        // Monthly retainer line item
        $retainerAmount = (float) ($project->retainer_monthly_amount ?? 0);
        if ($retainerAmount > 0) {
            $items[] = [
                'title' => "Retainer — {$monthLabel}",
                'description' => "Monthly retainer fee for {$project->name}",
                'quantity' => 1,
                'unit' => 'month',
                'unit_price' => $retainerAmount,
            ];
        } else {
            $warnings[] = 'No retainer monthly amount configured on this project.';
        }

        // Calculate overage
        $hoursBank = (float) ($project->retainer_hours_bank ?? 0);
        if ($hoursBank > 0) {
            $totalMinutes = TimeEntry::where('project_id', $projectId)
                ->where('is_billable', true)
                ->where('is_running', false)
                ->whereBetween('date', [$monthStart->toDateString(), $monthEnd->toDateString()])
                ->sum('duration_minutes');

            $totalHours = round($totalMinutes / 60, 2);
            $overageHours = round(max(0, $totalHours - $hoursBank), 2);

            if ($overageHours > 0) {
                $overageRate = (float) ($project->hourly_rate ?? 0);
                if ($overageRate <= 0) {
                    $warnings[] = 'Overage hours detected but no hourly rate configured on project for overage billing.';
                }

                $items[] = [
                    'title' => "Overage Hours — {$monthLabel}",
                    'description' => sprintf(
                        '%.2f hours tracked, %.2f hours included, %.2f hours overage',
                        $totalHours,
                        $hoursBank,
                        $overageHours,
                    ),
                    'quantity' => $overageHours,
                    'unit' => 'hour',
                    'unit_price' => $overageRate,
                ];
            }
        }

        // Get time entry IDs for the month (to mark as billed)
        $timeEntryIds = TimeEntry::where('project_id', $projectId)
            ->where('is_billable', true)
            ->where('is_running', false)
            ->whereNull('invoice_id')
            ->whereBetween('date', [$monthStart->toDateString(), $monthEnd->toDateString()])
            ->pluck('id')
            ->all();

        return [
            'payloads' => $this->buildInvoicePayloads($project, "Retainer Invoice — {$project->name} — {$monthLabel}"),
            'items' => $items,
            'time_entry_ids' => $timeEntryIds,
            'warnings' => $warnings,
            'summary' => [
                'hours_bank' => $hoursBank,
                'hours_used' => round($totalMinutes / 60, 2),
                'hours_overage' => $overageHours,
            ],
        ];
    }

    /**
     * Get unbilled billable expenses for a project.
     */
    public function getUnbilledExpenses(int $projectId): Collection
    {
        return Expense::where('project_id', $projectId)
            ->where('is_billable', true)
            ->whereNull('invoice_id')
            ->orderBy('date')
            ->get();
    }

    /**
     * Build base invoice payloads from a project.
     */
    private function buildInvoicePayloads(Project $project, string $title = ''): array
    {
        return [
            'client_id' => $project->client_id,
            'project_id' => $project->id,
            'title' => $title ?: "Invoice — {$project->name}",
            'discount_type' => 'none',
            'discount_value' => 0,
            'tax_rate' => 11,
            'bank_name' => Setting::where('key', 'bank_name')->value('value') ?? '',
            'bank_account_name' => Setting::where('key', 'bank_account_name')->value('value') ?? '',
            'bank_account_number' => Setting::where('key', 'bank_account_number')->value('value') ?? '',
        ];
    }
}
