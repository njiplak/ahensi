<?php

namespace App\Contract\Team;

use App\Contract\BaseContract;

interface TeamContract extends BaseContract
{
    public function register(array $payloads, array $assignRole = []);

    public function updateMember($id, array $payloads, array $assignRole = []);
}
