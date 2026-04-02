<?php

namespace App\Service\Client;

use App\Contract\Client\ClientContract;
use App\Models\Client;
use App\Service\BaseService;

class ClientService extends BaseService implements ClientContract
{
    public function __construct(Client $model)
    {
        parent::__construct($model);
    }
}
