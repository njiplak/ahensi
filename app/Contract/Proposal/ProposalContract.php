<?php

namespace App\Contract\Proposal;

use App\Contract\BaseContract;

interface ProposalContract extends BaseContract
{
    public function createWithItems(array $payloads, array $items): mixed;
    public function updateWithItems(int $id, array $payloads, array $items): mixed;
    public function findByToken(string $token): mixed;
    public function markAsSent(int $id): mixed;
    public function markAsViewed(string $token): mixed;
    public function accept(string $token): mixed;
    public function reject(string $token, ?string $reason): mixed;
}
