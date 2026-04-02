<?php

namespace App\Contract\TimeEntry;

use App\Contract\BaseContract;

interface TimeEntryContract extends BaseContract
{
    public function toggleTimer($taskId, $projectId, $userId);
}
