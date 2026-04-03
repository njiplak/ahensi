<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $permissions = [
            'client.view', 'client.create', 'client.update', 'client.delete',
            'lead.view', 'lead.create', 'lead.update', 'lead.delete',
            'project.view', 'project.create', 'project.update', 'project.delete',
            'milestone.view', 'milestone.create', 'milestone.update', 'milestone.delete',
            'proposal.view', 'proposal.create', 'proposal.update', 'proposal.delete',
            'service.view', 'service.create', 'service.update', 'service.delete',
            'invoice.view', 'invoice.create', 'invoice.update', 'invoice.delete',
            'expense.view', 'expense.create', 'expense.update', 'expense.delete',
            'task.view', 'task.create', 'task.update', 'task.delete',
            'time_entry.view', 'time_entry.create', 'time_entry.update', 'time_entry.delete',
            'saas-startup.view', 'saas-startup.create', 'saas-startup.update', 'saas-startup.delete',
            'user.view', 'user.create', 'user.update', 'user.delete',
            'role.view', 'role.create', 'role.update', 'role.delete',
            'resource.view',
            'setting.manage',
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate(['name' => $permission, 'guard_name' => 'web']);
        }

        $superAdmin = Role::firstOrCreate(['name' => 'super_admin', 'guard_name' => 'web']);
        $superAdmin->syncPermissions($permissions);

        $admin = Role::firstOrCreate(['name' => 'admin', 'guard_name' => 'web']);
        $admin->syncPermissions(
            collect($permissions)
                ->reject(fn ($p) => str_starts_with($p, 'role.') || $p === 'setting.manage')
                ->values()
                ->all()
        );

        $projectManager = Role::firstOrCreate(['name' => 'project_manager', 'guard_name' => 'web']);
        $projectManager->syncPermissions([
            'client.view',
            'lead.view', 'lead.create', 'lead.update', 'lead.delete',
            'project.view', 'project.create', 'project.update', 'project.delete',
            'milestone.view', 'milestone.create', 'milestone.update', 'milestone.delete',
            'task.view', 'task.create', 'task.update', 'task.delete',
            'time_entry.view', 'time_entry.create', 'time_entry.update', 'time_entry.delete',
            'proposal.view', 'proposal.create', 'proposal.update', 'proposal.delete',
            'saas-startup.view', 'saas-startup.create', 'saas-startup.update', 'saas-startup.delete',
            'service.view',
            'invoice.view',
            'expense.view', 'expense.create',
            'user.view',
            'resource.view',
        ]);

        $member = Role::firstOrCreate(['name' => 'member', 'guard_name' => 'web']);
        $member->syncPermissions([
            'client.view',
            'project.view',
            'milestone.view',
            'task.view', 'task.create', 'task.update',
            'time_entry.view', 'time_entry.create', 'time_entry.update',
            'service.view',
            'invoice.view',
            'expense.view',
        ]);
    }
}
