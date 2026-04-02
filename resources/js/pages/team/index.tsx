import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';

import IndexPage from '@/components/index-page';
import AppLayout from '@/layouts/app-layout';
import { createDateColumn } from '@/lib/column-helpers';
import {
    create,
    destroy as destroyRoute,
    destroyBulk,
    fetch as fetchRoute,
    show,
} from '@/routes/backoffice/team';
import type { TeamMember } from '@/types/team';

type TeamMemberWithUtilization = TeamMember & {
    hours_this_week?: number;
};

const helper = createColumnHelper<TeamMemberWithUtilization>();

const columns: ColumnDef<TeamMemberWithUtilization, any>[] = [
    helper.accessor('name', {
        id: 'name',
        header: 'Name',
        enableColumnFilter: false,
        enableHiding: false,
    }),
    helper.accessor('email', {
        id: 'email',
        header: 'Email',
        enableColumnFilter: false,
        enableHiding: false,
    }),
    helper.display({
        id: 'job_title',
        header: 'Job Title',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => ctx.row.original.job_title ?? '-',
    }),
    helper.display({
        id: 'department',
        header: 'Department',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => ctx.row.original.department ?? '-',
    }),
    helper.display({
        id: 'role',
        header: 'Role',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => {
            const roleName = ctx.row.original.roles?.[0]?.name;
            if (!roleName) return '-';
            return (
                <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
                    {roleName.replace(/_/g, ' ')}
                </span>
            );
        },
    }),
    helper.display({
        id: 'utilization',
        header: 'Utilization',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => {
            const member = ctx.row.original;
            const hours = member.hours_this_week ?? 0;
            const capacity = member.capacity_hours_per_week;
            const percentage = capacity > 0 ? Math.round((hours / capacity) * 100) : 0;
            const overCapacity = hours > capacity;

            return (
                <div className="flex items-center gap-2">
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                        <div
                            className={`h-full rounded-full ${
                                overCapacity
                                    ? 'bg-red-500'
                                    : percentage >= 80
                                      ? 'bg-orange-500'
                                      : 'bg-green-500'
                            }`}
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                        />
                    </div>
                    <span className={`text-xs font-medium ${overCapacity ? 'text-red-600' : 'text-muted-foreground'}`}>
                        {hours}h / {capacity}h
                    </span>
                </div>
            );
        },
    }),
    helper.display({
        id: 'status',
        header: 'Status',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => {
            const status = ctx.row.original.status;
            const colors: Record<string, string> = {
                active: 'bg-green-50 text-green-700 ring-green-600/20',
                inactive: 'bg-gray-50 text-gray-600 ring-gray-500/10',
            };
            return (
                <span
                    className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset ${colors[status] ?? ''}`}
                >
                    {status}
                </span>
            );
        },
    }),
    createDateColumn<TeamMemberWithUtilization>('created_at'),
];

const routes = { fetch: fetchRoute, destroy: destroyRoute, destroyBulk, show, create };

export default function TeamIndex() {
    return (
        <IndexPage<TeamMemberWithUtilization>
            title="Team Management"
            description="Manage your agency team members and their roles"
            addLabel="Add Member"
            columns={columns}
            routes={routes}
        />
    );
}

TeamIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
