import { router } from '@inertiajs/react';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { Copy, Send, CircleCheck, Ban } from 'lucide-react';
import { toast } from 'sonner';

import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import IndexPage from '@/components/index-page';
import AppLayout from '@/layouts/app-layout';
import { createDateColumn } from '@/lib/column-helpers';
import { FormResponse } from '@/lib/constant';
import {
    create,
    destroy as destroyRoute,
    destroyBulk,
    fetch as fetchRoute,
    markAsSent,
    markAsPaid,
    cancel as cancelRoute,
    show,
} from '@/routes/backoffice/invoice';
import type { Invoice } from '@/types/invoice';

const helper = createColumnHelper<Invoice>();

const formatCurrency = (value: number | null | undefined) => {
    if (!value) return '-';
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(Number(value));
};

const columns: ColumnDef<Invoice, any>[] = [
    helper.accessor('code', {
        id: 'code',
        header: 'Code',
        enableColumnFilter: false,
        enableHiding: false,
    }),
    helper.accessor('title', {
        id: 'title',
        header: 'Title',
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
        id: 'total',
        header: 'Total',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => formatCurrency(ctx.row.original.total),
    }),
    helper.display({
        id: 'status',
        header: 'Status',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => {
            const inv = ctx.row.original;
            const isOverdue = inv.is_overdue;
            const status = isOverdue ? 'overdue' : inv.status;
            const colors: Record<string, string> = {
                draft: 'bg-gray-50 text-gray-600 ring-gray-500/10',
                sent: 'bg-blue-50 text-blue-700 ring-blue-700/10',
                viewed: 'bg-purple-50 text-purple-700 ring-purple-700/10',
                paid: 'bg-green-50 text-green-700 ring-green-600/20',
                overdue: 'bg-red-50 text-red-700 ring-red-600/10',
                cancelled: 'bg-gray-50 text-gray-400 ring-gray-400/10',
            };
            return (
                <span
                    className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset ${colors[status] ?? ''}`}
                >
                    {status.replace('_', ' ')}
                </span>
            );
        },
    }),
    helper.display({
        id: 'due_date',
        header: 'Due Date',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => {
            const date = ctx.row.original.due_date;
            if (!date) return '-';
            return new Date(date).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            });
        },
    }),
    createDateColumn<Invoice>('created_at'),
];

const routes = { fetch: fetchRoute, destroy: destroyRoute, destroyBulk, show, create };

export default function InvoiceIndex() {
    const handleCopyUrl = (row: Invoice) => {
        const url = `${window.location.origin}/i/${row.token}`;
        navigator.clipboard.writeText(url);
        toast.success('Invoice URL copied to clipboard');
    };

    const handleMarkAsSent = (row: Invoice) => {
        router.post(markAsSent(row.id).url, {}, FormResponse);
    };

    const handleMarkAsPaid = (row: Invoice) => {
        router.post(markAsPaid(row.id).url, {
            paid_amount: row.total,
            payment_method: 'bank_transfer',
        }, FormResponse);
    };

    const handleCancel = (row: Invoice) => {
        router.post(cancelRoute(row.id).url, {}, FormResponse);
    };

    return (
        <IndexPage<Invoice>
            title="Invoice Management"
            description="Manage invoices and track payments"
            addLabel="New Invoice"
            columns={columns}
            routes={routes}
            actionExtras={(row) => (
                <>
                    {row.status === 'draft' && (
                        <DropdownMenuItem onClick={() => handleMarkAsSent(row)}>
                            <Send /> Mark as Sent
                        </DropdownMenuItem>
                    )}
                    {['sent', 'viewed'].includes(row.status) && (
                        <DropdownMenuItem onClick={() => handleMarkAsPaid(row)}>
                            <CircleCheck /> Mark as Paid
                        </DropdownMenuItem>
                    )}
                    {row.status !== 'draft' && row.status !== 'cancelled' && (
                        <DropdownMenuItem onClick={() => handleCopyUrl(row)}>
                            <Copy /> Copy URL
                        </DropdownMenuItem>
                    )}
                    {!['paid', 'cancelled'].includes(row.status) && (
                        <DropdownMenuItem className="text-red-500" onClick={() => handleCancel(row)}>
                            <Ban className="text-red-500" /> Cancel
                        </DropdownMenuItem>
                    )}
                </>
            )}
        />
    );
}

InvoiceIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
