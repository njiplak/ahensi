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
} from '@/routes/backoffice/project';
import type { Project } from '@/types/project';

const helper = createColumnHelper<Project>();

const statusColors: Record<string, string> = {
    draft: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    active: 'bg-green-50 text-green-700 ring-green-600/20',
    on_hold: 'bg-yellow-50 text-yellow-700 ring-yellow-600/20',
    completed: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    cancelled: 'bg-red-50 text-red-700 ring-red-600/10',
};

const priorityColors: Record<string, string> = {
    low: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    medium: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    high: 'bg-orange-50 text-orange-700 ring-orange-600/20',
    urgent: 'bg-red-50 text-red-700 ring-red-600/10',
};

const columns: ColumnDef<Project, any>[] = [
    helper.accessor('code', {
        id: 'code',
        header: 'Code',
        enableColumnFilter: false,
        enableHiding: false,
    }),
    helper.accessor('name', {
        id: 'name',
        header: 'Name',
        enableColumnFilter: false,
        enableHiding: false,
    }),
    helper.display({
        id: 'client_name',
        header: 'Client',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => ctx.row.original.client?.name ?? '-',
    }),
    helper.display({
        id: 'type',
        header: 'Type',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => (
            <span className="capitalize">
                {ctx.row.original.type.replace('_', ' ')}
            </span>
        ),
    }),
    helper.display({
        id: 'status',
        header: 'Status',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => {
            const status = ctx.row.original.status;
            return (
                <span
                    className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset ${statusColors[status] ?? ''}`}
                >
                    {status.replace('_', ' ')}
                </span>
            );
        },
    }),
    helper.display({
        id: 'priority',
        header: 'Priority',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => {
            const priority = ctx.row.original.priority;
            return (
                <span
                    className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset ${priorityColors[priority] ?? ''}`}
                >
                    {priority}
                </span>
            );
        },
    }),
    createDateColumn<Project>('created_at'),
];

const routes = { fetch: fetchRoute, destroy: destroyRoute, destroyBulk, show, create };

export default function ProjectIndex() {
    return (
        <IndexPage<Project>
            title="Project Management"
            description="Manage your agency projects"
            addLabel="Add Project"
            columns={columns}
            routes={routes}
        />
    );
}

ProjectIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
