<?php

namespace App\Contract\Task;

use App\Contract\BaseContract;

interface TaskContract extends BaseContract
{
    public function updateStatus($id, string $status);
}
