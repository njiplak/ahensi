<?php

namespace App\Service\Service;

use App\Contract\Service\ServiceContract;
use App\Models\Service;
use App\Service\BaseService;

class ServiceService extends BaseService implements ServiceContract
{
    public function __construct(Service $model)
    {
        parent::__construct($model);
    }
}
