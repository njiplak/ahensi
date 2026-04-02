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
} from '@/routes/backoffice/expense';
import type { Expense } from '@/types/expense';

const helper = createColumnHelper<Expense>();

const categoryColors: Record<string, string> = {
    vendor: 'bg-purple-50 text-purple-700 ring-purple-700/10',
    software: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    hosting: 'bg-cyan-50 text-cyan-700 ring-cyan-700/10',
    stock_asset: 'bg-orange-50 text-orange-700 ring-orange-600/20',
    marketing: 'bg-pink-50 text-pink-700 ring-pink-700/10',
    operational: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    other: 'bg-gray-50 text-gray-600 ring-gray-500/10',
};

const formatCurrency = (value: number | null | undefined) => {
    if (!value) return '-';
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(Number(value));
};

const columns: ColumnDef<Expense, any>[] = [
    helper.display({
        id: 'date',
        header: 'Date',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) =>
            new Date(ctx.row.original.date).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            }),
    }),
    helper.accessor('title', {
        id: 'title',
        header: 'Title',
        enableColumnFilter: false,
        enableHiding: false,
    }),
    helper.display({
        id: 'category',
        header: 'Category',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => {
            const cat = ctx.row.original.category;
            return (
                <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset ${categoryColors[cat] ?? ''}`}>
                    {cat.replace('_', ' ')}
                </span>
            );
        },
    }),
    helper.display({
        id: 'project_name',
        header: 'Project',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => ctx.row.original.project?.code ?? '-',
    }),
    helper.display({
        id: 'amount',
        header: 'Amount',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => formatCurrency(ctx.row.original.amount),
    }),
    helper.display({
        id: 'is_billable',
        header: 'Billable',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) =>
            ctx.row.original.is_billable ? (
                <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">yes</span>
            ) : (
                <span className="text-xs text-gray-400">no</span>
            ),
    }),
    helper.accessor('vendor_name', {
        id: 'vendor_name',
        header: 'Vendor',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => ctx.getValue() ?? '-',
    }),
    createDateColumn<Expense>('created_at'),
];

const routes = { fetch: fetchRoute, destroy: destroyRoute, destroyBulk, show, create };

export default function ExpenseIndex() {
    return (
        <IndexPage<Expense>
            title="Expense Tracking"
            description="Track project and operational expenses"
            addLabel="Add Expense"
            columns={columns}
            routes={routes}
        />
    );
}

ExpenseIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
