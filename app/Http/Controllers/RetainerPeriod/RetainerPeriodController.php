<?php

namespace App\Http\Controllers\RetainerPeriod;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\RetainerPeriod;
use App\Models\TimeEntry;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RetainerPeriodController extends Controller
{
    public function fetch(int $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $periods = $project->retainerPeriods()->get();

        $periodsWithUsage = $periods->map(function (RetainerPeriod $period) use ($projectId) {
            $hoursUsed = TimeEntry::where('project_id', $projectId)
                ->whereBetween('date', [$period->period_start->toDateString(), $period->period_end->toDateString()])
                ->sum('duration_minutes') / 60;

            $totalAvailable = (float) $period->hours_bank + (float) $period->hours_rollover;
            $remaining = $totalAvailable - $hoursUsed;

            return [
                'id' => $period->id,
                'period_start' => $period->period_start->toDateString(),
                'period_end' => $period->period_end->toDateString(),
                'hours_bank' => (float) $period->hours_bank,
                'hours_rollover' => (float) $period->hours_rollover,
                'total_available' => round($totalAvailable, 1),
                'hours_used' => round($hoursUsed, 1),
                'remaining' => round($remaining, 1),
                'utilization_pct' => $totalAvailable > 0 ? round(($hoursUsed / $totalAvailable) * 100) : 0,
                'status' => $period->status,
                'notes' => $period->notes,
                'created_at' => $period->created_at->toIso8601String(),
            ];
        });

        return response()->json(['items' => $periodsWithUsage]);
    }

    public function store(Request $request, int $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $request->validate([
            'period_start' => ['required', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        $periodStart = Carbon::parse($request->period_start)->startOfMonth();
        $periodEnd = $periodStart->copy()->endOfMonth();

        $existing = RetainerPeriod::where('project_id', $projectId)
            ->where('period_start', $periodStart->toDateString())
            ->first();

        if ($existing) {
            return response()->json(['message' => 'Period already exists for this month'], 422);
        }

        $rollover = 0;
        if ($project->retainer_rollover_enabled) {
            $previousPeriod = RetainerPeriod::where('project_id', $projectId)
                ->where('status', 'closed')
                ->orderByDesc('period_start')
                ->first();

            if ($previousPeriod) {
                $previousUsed = TimeEntry::where('project_id', $projectId)
                    ->whereBetween('date', [$previousPeriod->period_start->toDateString(), $previousPeriod->period_end->toDateString()])
                    ->sum('duration_minutes') / 60;

                $previousAvailable = (float) $previousPeriod->hours_bank + (float) $previousPeriod->hours_rollover;
                $unused = max(0, $previousAvailable - $previousUsed);

                if ($project->retainer_max_rollover_hours) {
                    $unused = min($unused, (float) $project->retainer_max_rollover_hours);
                }

                $rollover = round($unused, 2);
            }
        }

        $period = RetainerPeriod::create([
            'project_id' => $projectId,
            'period_start' => $periodStart->toDateString(),
            'period_end' => $periodEnd->toDateString(),
            'hours_bank' => $project->retainer_hours_bank ?? 0,
            'hours_rollover' => $rollover,
            'status' => 'active',
            'notes' => $request->notes,
        ]);

        return response()->json(['item' => $period], 201);
    }

    public function close(int $projectId, int $periodId): JsonResponse
    {
        $period = RetainerPeriod::where('project_id', $projectId)
            ->where('id', $periodId)
            ->firstOrFail();

        $period->update(['status' => 'closed']);

        return response()->json(['item' => $period]);
    }

    public function destroy(int $projectId, int $periodId): JsonResponse
    {
        $period = RetainerPeriod::where('project_id', $projectId)
            ->where('id', $periodId)
            ->firstOrFail();

        $period->delete();

        return response()->json(['message' => 'Period deleted']);
    }
}
