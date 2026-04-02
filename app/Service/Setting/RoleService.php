<?php

namespace App\Service\Setting;

use App\Contract\Setting\RoleContract;
use App\Service\BaseService;
use Exception;
use Illuminate\Support\Facades\DB;
use Spatie\Permission\Models\Role;

class RoleService extends BaseService implements RoleContract
{
    protected array $relation = ['permissions'];

    public function __construct(Role $model)
    {
        parent::__construct($model);
    }

    public function create($payloads)
    {
        try {
            $permissions = $payloads['permissions'] ?? [];
            unset($payloads['permissions']);

            DB::beginTransaction();
            $model = $this->model->create($payloads);
            $model->syncPermissions($permissions);
            DB::commit();

            return $model->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function update($id, $payloads)
    {
        try {
            $permissions = $payloads['permissions'] ?? [];
            unset($payloads['permissions']);

            DB::beginTransaction();
            $model = $this->model->findOrFail($id);

            if ($model->name === 'super_admin' && isset($payloads['name']) && $payloads['name'] !== 'super_admin') {
                return new Exception('The super_admin role cannot be renamed.');
            }

            $model->update($payloads);
            $model->syncPermissions($permissions);
            DB::commit();

            return $model->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function destroy($id)
    {
        try {
            $model = $this->model->findOrFail($id);

            if ($model->name === 'super_admin') {
                return new Exception('The super_admin role cannot be deleted.');
            }

            DB::beginTransaction();
            $model->syncPermissions([]);
            $model->delete();
            DB::commit();

            return true;
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function bulkDeleteByIds(array $ids)
    {
        try {
            $superAdminRole = $this->model->where('name', 'super_admin')->first();
            if ($superAdminRole && in_array($superAdminRole->id, $ids)) {
                return new Exception('The super_admin role cannot be deleted.');
            }

            DB::beginTransaction();
            $roles = $this->model->whereIn('id', $ids)->get();
            foreach ($roles as $role) {
                $role->syncPermissions([]);
                $role->delete();
            }
            DB::commit();

            return true;
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }
}
