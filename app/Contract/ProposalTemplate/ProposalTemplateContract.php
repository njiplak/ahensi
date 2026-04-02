<?php

namespace App\Contract\ProposalTemplate;

use App\Contract\BaseContract;

interface ProposalTemplateContract extends BaseContract
{
    public function createWithItems(array $payloads, array $items): mixed;
    public function updateWithItems(int $id, array $payloads, array $items): mixed;
    public function createFromProposal(int $proposalId): mixed;
}
