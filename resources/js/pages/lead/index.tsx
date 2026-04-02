import { router } from '@inertiajs/react';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { BarChart3, Gauge, KanbanSquare, List, PieChart, Plus, TrendingUp } from 'lucide-react';
import { useState } from 'react';

import { DeleteDialog } from '@/components/delete-dialog';
import IndexPage from '@/components/index-page';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { createDateColumn } from '@/lib/column-helpers';
import {
    create,
    destroy as destroyRoute,
    destroyBulk,
    fetch as fetchRoute,
    show,
} from '@/routes/backoffice/lead';
import type { Lead } from '@/types/lead';
import { formatCurrency } from '@/types/lead';

import DealAnalytics from './partials/deal-analytics';
import DealVelocity from './partials/deal-velocity';
import LeadPipeline from './partials/lead-pipeline';
import SalesForecast from './partials/sales-forecast';
import SourceAnalytics from './partials/source-analytics';

const helper = createColumnHelper<Lead>();

const statusColors: Record<string, string> = {
    inquiry: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    qualified: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    proposal_sent: 'bg-purple-50 text-purple-700 ring-purple-700/10',
    negotiating: 'bg-yellow-50 text-yellow-700 ring-yellow-600/20',
    won: 'bg-green-50 text-green-700 ring-green-600/20',
    lost: 'bg-red-50 text-red-700 ring-red-600/10',
};

const columns: ColumnDef<Lead, any>[] = [
    helper.accessor('code', {
        id: 'code',
        header: 'Code',
        enableColumnFilter: false,
        enableHiding: false,
    }),
    helper.accessor('company_name', {
        id: 'company_name',
        header: 'Company',
        enableColumnFilter: false,
        enableHiding: false,
    }),
    helper.accessor('contact_name', {
        id: 'contact_name',
        header: 'Contact',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => ctx.getValue() ?? '-',
    }),
    helper.display({
        id: 'source',
        header: 'Source',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => (
            <span className="capitalize">
                {ctx.row.original.source?.replace('_', ' ') ?? '-'}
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
        id: 'estimated_value',
        header: 'Est. Value',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => {
            const value = ctx.row.original.estimated_value;
            if (!value) return '-';
            return formatCurrency(Number(value), ctx.row.original.currency ?? 'IDR');
        },
    }),
    helper.display({
        id: 'assignee_name',
        header: 'Assigned To',
        enableColumnFilter: false,
        enableHiding: false,
        cell: (ctx) => ctx.row.original.assignee?.name ?? '-',
    }),
    createDateColumn<Lead>('created_at'),
];

const routes = { fetch: fetchRoute, destroy: destroyRoute, destroyBulk, show, create };

type ViewMode = 'table' | 'pipeline' | 'analytics' | 'deals' | 'forecast' | 'velocity';

export default function LeadIndex() {
    const [view, setView] = useState<ViewMode>('table');

    const viewToggle = (
        <div className="flex rounded-lg border">
            <Button
                variant={view === 'table' ? 'secondary' : 'ghost'}
                size="sm"
                className="rounded-r-none"
                onClick={() => setView('table')}
                title="Table view"
            >
                <List className="size-4" />
            </Button>
            <Button
                variant={view === 'pipeline' ? 'secondary' : 'ghost'}
                size="sm"
                className="rounded-none border-x"
                onClick={() => setView('pipeline')}
                title="Pipeline view"
            >
                <KanbanSquare className="size-4" />
            </Button>
            <Button
                variant={view === 'analytics' ? 'secondary' : 'ghost'}
                size="sm"
                className="rounded-none border-r"
                onClick={() => setView('analytics')}
                title="Source analytics"
            >
                <BarChart3 className="size-4" />
            </Button>
            <Button
                variant={view === 'deals' ? 'secondary' : 'ghost'}
                size="sm"
                className="rounded-none border-r"
                onClick={() => setView('deals')}
                title="Deal analytics"
            >
                <PieChart className="size-4" />
            </Button>
            <Button
                variant={view === 'forecast' ? 'secondary' : 'ghost'}
                size="sm"
                className="rounded-none border-r"
                onClick={() => setView('forecast')}
                title="Sales forecast"
            >
                <TrendingUp className="size-4" />
            </Button>
            <Button
                variant={view === 'velocity' ? 'secondary' : 'ghost'}
                size="sm"
                className="rounded-l-none"
                onClick={() => setView('velocity')}
                title="Deal velocity"
            >
                <Gauge className="size-4" />
            </Button>
        </div>
    );

    if (view === 'pipeline') {
        return (
            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col">
                        <h1 className="text-xl font-semibold">Lead Pipeline</h1>
                        <p className="hidden text-sm text-gray-500 sm:block">Drag leads between stages</p>
                    </div>
                    <div className="flex gap-2">
                        {viewToggle}
                        <Button onClick={() => router.visit(create().url)}>
                            <Plus className="size-4" />
                            <span className="hidden sm:inline">Add Lead</span>
                        </Button>
                    </div>
                </div>
                <LeadPipeline />
            </div>
        );
    }

    if (view === 'analytics') {
        return (
            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col">
                        <h1 className="text-xl font-semibold">Lead Source Analytics</h1>
                        <p className="hidden text-sm text-gray-500 sm:block">Conversion rates and pipeline value by source</p>
                    </div>
                    <div className="flex gap-2">
                        {viewToggle}
                    </div>
                </div>
                <SourceAnalytics />
            </div>
        );
    }

    if (view === 'deals') {
        return (
            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col">
                        <h1 className="text-xl font-semibold">Deal Won/Lost Analytics</h1>
                        <p className="hidden text-sm text-gray-500 sm:block">Win rates, deal size, time-to-close, and lost reasons</p>
                    </div>
                    <div className="flex gap-2">
                        {viewToggle}
                    </div>
                </div>
                <DealAnalytics />
            </div>
        );
    }

    if (view === 'forecast') {
        return (
            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col">
                        <h1 className="text-xl font-semibold">Sales Forecast</h1>
                        <p className="hidden text-sm text-gray-500 sm:block">Revenue projections based on pipeline and contracts</p>
                    </div>
                    <div className="flex gap-2">
                        {viewToggle}
                    </div>
                </div>
                <SalesForecast />
            </div>
        );
    }

    if (view === 'velocity') {
        return (
            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col">
                        <h1 className="text-xl font-semibold">Deal Velocity</h1>
                        <p className="hidden text-sm text-gray-500 sm:block">Time in each stage, bottlenecks, and cycle analysis</p>
                    </div>
                    <div className="flex gap-2">
                        {viewToggle}
                    </div>
                </div>
                <DealVelocity />
            </div>
        );
    }

    return (
        <IndexPage<Lead>
            title="Lead Management"
            description="Manage your sales pipeline and prospects"
            addLabel="Add Lead"
            columns={columns}
            routes={routes}
            headerActions={viewToggle}
        />
    );
}

LeadIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
