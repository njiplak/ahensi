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
} from '@/routes/backoffice/service';
import type { Service } from '@/types/service';

const helper = createColumnHelper<Service>();

const columns: ColumnDef<Service, any>[] = [
    helper.accessor('name', {
        id: 'name',
        header: 'Name',
        enableColumnFilter: false,
        enableHiding: false,
    }),
    helper.accessor('category', {
        id: 'category',
        header: 'Category',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => ctx.getValue() ?? '-',
    }),
    helper.display({
        id: 'base_price',
        header: 'Base Price',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => {
            const price = ctx.row.original.base_price;
            if (!price) return '-';
            return new Intl.NumberFormat('id-ID', {
                style: 'currency',
                currency: 'IDR',
                minimumFractionDigits: 0,
            }).format(Number(price));
        },
    }),
    helper.display({
        id: 'pricing_unit',
        header: 'Unit',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => (
            <span className="capitalize">
                {ctx.row.original.pricing_unit.replace('_', ' ')}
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
    createDateColumn<Service>('created_at'),
];

const routes = { fetch: fetchRoute, destroy: destroyRoute, destroyBulk, show, create };

export default function ServiceIndex() {
    return (
        <IndexPage<Service>
            title="Service Catalog"
            description="Manage your agency services and pricing"
            addLabel="Add Service"
            columns={columns}
            routes={routes}
        />
    );
}

ServiceIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
