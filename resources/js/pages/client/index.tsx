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
} from '@/routes/backoffice/client';
import type { Client } from '@/types/client';

const helper = createColumnHelper<Client>();

const columns: ColumnDef<Client, any>[] = [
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
        id: 'type',
        header: 'Type',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => (
            <span className="capitalize">{ctx.row.original.type}</span>
        ),
    }),
    helper.accessor('industry', {
        id: 'industry',
        header: 'Industry',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => ctx.getValue() ?? '-',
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
                archived: 'bg-red-50 text-red-700 ring-red-600/10',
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
    createDateColumn<Client>('created_at'),
];

const routes = { fetch: fetchRoute, destroy: destroyRoute, destroyBulk, show, create };

export default function ClientIndex() {
    return (
        <IndexPage<Client>
            title="Client Management"
            description="Manage your agency clients"
            addLabel="Add Client"
            columns={columns}
            routes={routes}
        />
    );
}

ClientIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
