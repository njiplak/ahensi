import { usePage } from '@inertiajs/react';
import type { SharedData } from '@/types';

export function useCan() {
    const { auth } = usePage<SharedData>().props;
    const permissions = auth.permissions ?? [];
    const roles = auth.roles ?? [];

    return {
        can: (permission: string) => permissions.includes(permission),
        hasRole: (role: string) => roles.includes(role),
        isSuperAdmin: () => roles.includes('super_admin'),
    };
}
