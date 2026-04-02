import { router } from '@inertiajs/react';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { Copy, FileText, Send } from 'lucide-react';
import { toast } from 'sonner';

import IndexPage from '@/components/index-page';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import AppLayout from '@/layouts/app-layout';
import { FormResponse } from '@/lib/constant';
import { createDateColumn } from '@/lib/column-helpers';
import {
    create,
    destroy as destroyRoute,
    destroyBulk,
    fetch as fetchRoute,
    show,
    markAsSent,
} from '@/routes/backoffice/contract';
import type { Contract } from '@/types/contract';

const helper = createColumnHelper<Contract>();

const statusColors: Record<string, string> = {
    draft: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    sent: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    viewed: 'bg-purple-50 text-purple-700 ring-purple-700/10',
    signed: 'bg-green-50 text-green-700 ring-green-600/20',
};

const formatCurrency = (value: number | null) => {
    if (!value && value !== 0) return '-';
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
};

const columns: ColumnDef<Contract, any>[] = [
    helper.accessor('code', { id: 'code', header: 'Code', enableColumnFilter: false, enableHiding: false }),
    helper.accessor('title', { id: 'title', header: 'Title', enableColumnFilter: false, enableHiding: false }),
    helper.display({
        id: 'client_name',
        header: 'Client',
        enableColumnFilter: false,
        cell: (ctx) => ctx.row.original.client?.name ?? '-',
    }),
    helper.display({
        id: 'total_value',
        header: 'Value',
        enableColumnFilter: false,
        cell: (ctx) => formatCurrency(ctx.row.original.total_value),
    }),
    helper.display({
        id: 'status',
        header: 'Status',
        enableColumnFilter: false,
        cell: (ctx) => {
            const status = ctx.row.original.status;
            return (
                <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset ${statusColors[status] ?? ''}`}>
                    {status}
                </span>
            );
        },
    }),
    createDateColumn<Contract>('created_at'),
];

const routes = { fetch: fetchRoute, destroy: destroyRoute, destroyBulk, show, create };

export default function ContractIndex() {
    const actionExtras = (row: Contract) => (
        <>
            {row.status === 'draft' && (
                <DropdownMenuItem onClick={() => router.post(markAsSent(row.id).url, {}, FormResponse)}>
                    <Send className="mr-2 size-3.5" /> Mark as Sent
                </DropdownMenuItem>
            )}
            {row.status !== 'draft' && (
                <DropdownMenuItem
                    onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/c/${row.token}`);
                        toast.success('Public URL copied');
                    }}
                >
                    <Copy className="mr-2 size-3.5" /> Copy URL
                </DropdownMenuItem>
            )}
        </>
    );

    return (
        <IndexPage<Contract>
            title="Contracts / SOW"
            description="Manage contracts and statements of work"
            addLabel="New Contract"
            columns={columns}
            routes={routes}
            actionExtras={actionExtras}
        />
    );
}

ContractIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
