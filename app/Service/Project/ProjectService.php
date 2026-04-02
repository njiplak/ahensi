<?php

namespace App\Service\Project;

use App\Contract\Project\ProjectContract;
use App\Models\Project;
use App\Service\BaseService;
use Exception;
use Illuminate\Support\Facades\DB;

class ProjectService extends BaseService implements ProjectContract
{
    protected array $relation = ['client'];

    public function __construct(Project $model)
    {
        parent::__construct($model);
    }

    public function createWithMilestones(array $payloads, array $milestones): mixed
    {
        try {
            DB::beginTransaction();

            $project = $this->model->create($payloads);

            foreach ($milestones as $index => $milestone) {
                $milestone['sort_order'] = $milestone['sort_order'] ?? $index;
                $project->milestones()->create($milestone);
            }

            DB::commit();

            return $project->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }
}
