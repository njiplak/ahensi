<?php

namespace App\Service\Milestone;

use App\Contract\Milestone\MilestoneContract;
use App\Models\Milestone;
use App\Service\BaseService;

class MilestoneService extends BaseService implements MilestoneContract
{
    protected array $relation = ['project'];

    public function __construct(Milestone $model)
    {
        parent::__construct($model);
    }
}
