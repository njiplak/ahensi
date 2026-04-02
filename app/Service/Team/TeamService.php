<?php

namespace App\Service\Team;

use App\Contract\Team\TeamContract;
use App\Models\User;
use App\Service\BaseService;
use Exception;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class TeamService extends BaseService implements TeamContract
{
    protected array $relation = ['roles'];

    public function __construct(User $model)
    {
        parent::__construct($model);
    }

    public function register(array $payloads, array $assignRole = [])
    {
        try {
            $payloads['password'] = Hash::make($payloads['password']);

            DB::beginTransaction();
            $user = $this->model->create($payloads);

            if (!empty($assignRole)) {
                $user->assignRole($assignRole);
            }

            DB::commit();

            return $user->load($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function updateMember($id, array $payloads, array $assignRole = [])
    {
        try {
            if (isset($payloads['password']) && $payloads['password'] !== '') {
                $payloads['password'] = Hash::make($payloads['password']);
            } else {
                unset($payloads['password']);
            }

            $user = $this->model->findOrFail($id);

            if ($user->hasRole('super_admin')) {
                $superAdminCount = $this->model->role('super_admin')->count();

                $removingSuperAdmin = !empty($assignRole) && !in_array('super_admin', $assignRole);
                $deactivating = isset($payloads['status']) && $payloads['status'] === 'inactive';

                if ($superAdminCount <= 1 && ($removingSuperAdmin || $deactivating)) {
                    return new Exception('Cannot remove or deactivate the last super admin.');
                }
            }

            DB::beginTransaction();
            $user->update($payloads);

            if (!empty($assignRole)) {
                $user->syncRoles($assignRole);
            }

            DB::commit();

            return $user->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function bulkDeleteByIds(array $ids)
    {
        try {
            $currentUserId = auth()->id();
            if (in_array($currentUserId, $ids)) {
                return new Exception('You cannot delete your own account.');
            }

            $users = $this->model->whereIn('id', $ids)->get();

            $superAdminsToDelete = $users->filter(fn ($u) => $u->hasRole('super_admin'));
            if ($superAdminsToDelete->isNotEmpty()) {
                $totalSuperAdmins = $this->model->role('super_admin')->count();
                $remainingAfterDelete = $totalSuperAdmins - $superAdminsToDelete->count();
                if ($remainingAfterDelete < 1) {
                    return new Exception('Cannot delete the last super admin.');
                }
            }

            DB::beginTransaction();
            foreach ($users as $user) {
                $user->syncRoles([]);
                $user->delete();
            }
            DB::commit();

            return true;
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function destroy($id)
    {
        try {
            $user = $this->model->findOrFail($id);

            if ($user->id === auth()->id()) {
                return new Exception('You cannot delete your own account.');
            }

            if ($user->hasRole('super_admin')) {
                $superAdminCount = $this->model->role('super_admin')->count();
                if ($superAdminCount <= 1) {
                    return new Exception('Cannot delete the last super admin.');
                }
            }

            DB::beginTransaction();
            $user->syncRoles([]);
            $user->delete();
            DB::commit();

            return true;
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }
}
