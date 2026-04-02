<?php

namespace App\Service\Expense;

use App\Contract\Expense\ExpenseContract;
use App\Models\Expense;
use App\Service\BaseService;

class ExpenseService extends BaseService implements ExpenseContract
{
    protected array $relation = ['project', 'client'];

    public function __construct(Expense $model)
    {
        parent::__construct($model);
    }
}
