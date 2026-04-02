<?php

namespace App\Contract\Contract;

use App\Contract\BaseContract;

interface ContractContract extends BaseContract
{
    public function findByToken(string $token): mixed;

    public function markAsSent(int $id): mixed;

    public function markAsViewed(string $token): mixed;

    public function sign(string $token, string $signedBy): mixed;
}
