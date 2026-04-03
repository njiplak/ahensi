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
} from '@/routes/backoffice/saas-startup';
import type { SaasStartup } from '@/types/saas-startup';
import { STATUS_COLORS, STATUS_LABELS, PHASE_LABELS, type SaasStartupStatus, type Phase } from '@/types/saas-startup';

const helper = createColumnHelper<SaasStartup>();

const columns: ColumnDef<SaasStartup, any>[] = [
    helper.accessor('code', { id: 'code', header: 'Code', enableColumnFilter: false, enableHiding: false }),
    helper.accessor('name', { id: 'name', header: 'Name', enableColumnFilter: false, enableHiding: false }),
    helper.display({
        id: 'status',
        header: 'Status',
        enableColumnFilter: false,
        cell: (ctx) => {
            const status = ctx.row.original.status;
            return (
                <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ring-1 ring-inset ${STATUS_COLORS[status] ?? ''}`}>
                    {STATUS_LABELS[status] ?? status}
                </span>
            );
        },
    }),
    helper.display({
        id: 'phase',
        header: 'Phase',
        enableColumnFilter: false,
        cell: (ctx) => {
            const phase = (ctx.row.original as any).phase as Phase | undefined;
            return phase ? PHASE_LABELS[phase] : '-';
        },
    }),
    helper.display({
        id: 'completion',
        header: 'Progress',
        enableColumnFilter: false,
        cell: (ctx) => {
            const completion = (ctx.row.original as any).completion ?? 0;
            return (
                <div className="flex items-center gap-2">
                    <div className="h-2 w-20 overflow-hidden rounded-full bg-gray-100">
                        <div
                            className="h-full rounded-full bg-blue-500 transition-all"
                            style={{ width: `${completion}%` }}
                        />
                    </div>
                    <span className="text-xs text-gray-500">{completion}%</span>
                </div>
            );
        },
    }),
    createDateColumn<SaasStartup>('created_at'),
];

const routes = { fetch: fetchRoute, destroy: destroyRoute, destroyBulk, show, create };

export default function SaasStartupIndex() {
    return (
        <IndexPage<SaasStartup>
            title="SaaS Startups"
            description="Structured planning from idea to growth"
            addLabel="New Startup"
            columns={columns}
            routes={routes}
        />
    );
}

SaasStartupIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
