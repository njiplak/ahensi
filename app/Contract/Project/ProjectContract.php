<?php

namespace App\Contract\Project;

use App\Contract\BaseContract;

interface ProjectContract extends BaseContract
{
    public function createWithMilestones(array $payloads, array $milestones): mixed;
}
