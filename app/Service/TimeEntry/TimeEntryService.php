<?php

namespace App\Service\TimeEntry;

use App\Contract\TimeEntry\TimeEntryContract;
use App\Models\TimeEntry;
use App\Service\BaseService;
use Carbon\Carbon;
use Exception;
use Illuminate\Support\Facades\DB;

class TimeEntryService extends BaseService implements TimeEntryContract
{
    protected array $relation = ['task', 'user'];

    public function __construct(TimeEntry $model)
    {
        parent::__construct($model);
    }

    public function toggleTimer($taskId, $projectId, $userId)
    {
        try {
            DB::beginTransaction();

            $running = $this->model
                ->where('user_id', $userId)
                ->where('is_running', true)
                ->first();

            if ($running) {
                $started = Carbon::parse($running->started_at);
                $elapsed = (int) $started->diffInMinutes(now());

                $running->update([
                    'is_running' => false,
                    'stopped_at' => now(),
                    'duration_minutes' => $running->duration_minutes + max($elapsed, 1),
                ]);

                if ($running->task_id == $taskId) {
                    DB::commit();
                    return $running->fresh($this->relation);
                }
            }

            $entry = $this->model->create([
                'task_id' => $taskId,
                'project_id' => $projectId,
                'user_id' => $userId,
                'is_billable' => true,
                'is_running' => true,
                'started_at' => now(),
                'duration_minutes' => 0,
                'date' => now()->toDateString(),
            ]);

            DB::commit();

            return $entry->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }
}
