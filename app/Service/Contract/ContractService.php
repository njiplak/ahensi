<?php

namespace App\Service\Contract;

use App\Contract\Contract\ContractContract;
use App\Models\Contract;
use App\Service\BaseService;
use Exception;
use Illuminate\Support\Facades\DB;

class ContractService extends BaseService implements ContractContract
{
    protected array $relation = ['client', 'proposal', 'project', 'creator'];

    public function __construct(Contract $model)
    {
        parent::__construct($model);
    }

    public function findByToken(string $token): mixed
    {
        try {
            return $this->model
                ->with($this->relation)
                ->where('token', $token)
                ->firstOrFail();
        } catch (Exception $e) {
            return $e;
        }
    }

    public function markAsSent(int $id): mixed
    {
        try {
            DB::beginTransaction();

            $contract = $this->model->findOrFail($id);
            $contract->update([
                'status' => 'sent',
                'sent_at' => now(),
            ]);

            DB::commit();

            return $contract->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function markAsViewed(string $token): mixed
    {
        try {
            $contract = $this->model->where('token', $token)->firstOrFail();

            if (is_null($contract->viewed_at) && $contract->status === 'sent') {
                $contract->update([
                    'status' => 'viewed',
                    'viewed_at' => now(),
                ]);
            }

            return $contract;
        } catch (Exception $e) {
            return $e;
        }
    }

    public function sign(string $token, string $signedBy): mixed
    {
        try {
            DB::beginTransaction();

            $contract = $this->model->where('token', $token)->firstOrFail();
            $contract->update([
                'status' => 'signed',
                'signed_at' => now(),
                'signed_by' => $signedBy,
            ]);

            DB::commit();

            return $contract->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }
}
