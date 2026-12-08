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
        // Reset cached roles and permissions
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // ---- Permissions ----
        $permissions = [
            // Survivors
            'view survivors',
            'create survivors',
            'update survivors',
            'delete survivors',

            // Cases
            'view gbv cases',
            'create gbv cases',
            'update gbv cases',
            'conclude gbv cases',
            'reopen gbv cases',

            // Case files
            'upload case files',
            'review case files',
            'delete case files',

            // Referrals
            'create referrals',
            'accept referrals',
            'complete referrals',

            // Notes & timelines
            'view case notes',
            'create case notes',
            'view private notes',
            'create timelines',

            // Perpetrators
            'manage perpetrators',

            // Admin
            'view users',          // ← new
            'manage users',
            'manage partners',
            'manage lookups',
            'view audit logs',
        ];

        foreach ($permissions as $permission) {
            Permission::findOrCreate($permission, 'web');
        }

        // ---- Roles ----
        $superAdmin = Role::findOrCreate('Super Admin', 'web');
        $admin = Role::findOrCreate('Admin', 'web');
        $caseWorker = Role::findOrCreate('Case Worker', 'web');
        $counsellor = Role::findOrCreate('Counsellor', 'web');
        $partner = Role::findOrCreate('Partner', 'web');

        // Super Admin: everything (includes view users + manage users)
        $superAdmin->syncPermissions(Permission::all());

        // Admin: everything EXCEPT lookups + user management.
        // Admins handle day-to-day operations; user management is
        // delegated to Super Admin and to each Partner for its own staff.
        $admin->syncPermissions(
            Permission::whereNotIn('name', [
                'manage lookups',
                'view users',
                'manage users',
            ])->get()
        );

        // Case Worker: unchanged
        $caseWorker->syncPermissions([
            'view survivors',
            'create survivors',
            'update survivors',
            'view gbv cases',
            'create gbv cases',
            'update gbv cases',
            'upload case files',
            'create referrals',
            'view case notes',
            'create case notes',
            'create timelines',
            'manage perpetrators',
        ]);

        // Counsellor: unchanged
        $counsellor->syncPermissions([
            'view survivors',
            'view gbv cases',
            'view case notes',
            'create case notes',
            'view private notes',
            'create timelines',
        ]);

        // Partner: unchanged domain perms + scoped user management.
        // UserPolicy restricts Partner to users where partner_id === actor.partner_id.
        $partner->syncPermissions([
            'view survivors',
            'create survivors',
            'view gbv cases',
            'create gbv cases',
            'create referrals',
            'accept referrals',
            'complete referrals',
            'upload case files',
            'view users',          // ← new
            'manage users',        // ← new
        ]);
    }
}