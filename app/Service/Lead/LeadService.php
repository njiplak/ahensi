<?php

namespace App\Service\Lead;

use App\Contract\Lead\LeadContract;
use App\Models\Lead;
use App\Service\BaseService;

class LeadService extends BaseService implements LeadContract
{
    protected array $relation = ['assignee'];

    public function __construct(Lead $model)
    {
        parent::__construct($model);
    }
}
