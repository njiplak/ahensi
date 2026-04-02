<?php

namespace App\Console\Commands;

use App\Models\ProjectActivity;
use App\Models\RecurringTaskSchedule;
use App\Models\Task;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class GenerateRecurringTasks extends Command
{
    protected $signature = 'tasks:generate-recurring';

    protected $description = 'Generate tasks from active recurring schedules that are due';

    public function handle(): int
    {
        $today = Carbon::today();

        $schedules = RecurringTaskSchedule::where('is_active', true)
            ->where('next_run_at', '<=', $today->toDateString())
            ->with('project:id,name')
            ->get();

        if ($schedules->isEmpty()) {
            $this->info('No recurring tasks due today.');
            return self::SUCCESS;
        }

        $generated = 0;

        foreach ($schedules as $schedule) {
            try {
                DB::beginTransaction();

                $maxOrder = Task::where('project_id', $schedule->project_id)->max('sort_order') ?? -1;

                Task::create([
                    'project_id' => $schedule->project_id,
                    'milestone_id' => $schedule->milestone_id,
                    'name' => $schedule->name,
                    'description' => $schedule->description,
                    'status' => 'todo',
                    'priority' => $schedule->priority,
                    'estimated_hours' => $schedule->estimated_hours,
                    'sort_order' => $maxOrder + 1,
                    'created_by' => $schedule->created_by,
                ]);

                $nextRun = match ($schedule->frequency) {
                    'daily' => $today->copy()->addDay(),
                    'weekly' => $today->copy()->addWeek(),
                    'biweekly' => $today->copy()->addWeeks(2),
                    'quarterly' => $today->copy()->addQuarter(),
                    default => $today->copy()->addMonth(),
                };

                $schedule->update([
                    'last_generated_at' => $today->toDateString(),
                    'next_run_at' => $nextRun->toDateString(),
                    'generated_count' => $schedule->generated_count + 1,
                ]);

                ProjectActivity::log(
                    $schedule->project_id,
                    'task_created',
                    "Auto-created recurring task \"{$schedule->name}\"",
                    $schedule->created_by,
                );

                DB::commit();
                $generated++;

                $this->info("Created task \"{$schedule->name}\" for {$schedule->project->name}");
            } catch (\Exception $e) {
                DB::rollBack();
                $this->error("Failed for schedule #{$schedule->id}: {$e->getMessage()}");
            }
        }

        $this->info("Done. {$generated} task(s) created.");

        return self::SUCCESS;
    }
}
