<?php

namespace App\Service\Task;

use App\Contract\Task\TaskContract;
use App\Models\Task;
use App\Service\BaseService;
use Exception;
use Illuminate\Support\Facades\DB;

class TaskService extends BaseService implements TaskContract
{
    protected array $relation = ['milestone', 'assignees', 'creator'];

    public function __construct(Task $model)
    {
        parent::__construct($model);
    }

    public function updateStatus($id, string $status)
    {
        try {
            DB::beginTransaction();

            $task = $this->model->findOrFail($id);
            $task->status = $status;
            $task->completed_at = $status === 'done' ? now() : null;
            $task->save();

            DB::commit();

            return $task->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }
}
