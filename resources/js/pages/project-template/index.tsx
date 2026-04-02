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
} from '@/routes/backoffice/project-template';

type ProjectTemplate = {
    id: number;
    name: string;
    description: string | null;
    type: string;
    estimated_hours: number | null;
    milestones_count: number;
    created_at: string;
};

const helper = createColumnHelper<ProjectTemplate>();

const columns: ColumnDef<ProjectTemplate, any>[] = [
    helper.accessor('name', {
        id: 'name',
        header: 'Name',
        enableColumnFilter: false,
        enableHiding: false,
    }),
    helper.accessor('type', {
        id: 'type',
        header: 'Type',
        enableColumnFilter: false,
        cell: (ctx) => <span className="capitalize">{ctx.getValue()?.replace('_', ' ') ?? '-'}</span>,
    }),
    helper.accessor('estimated_hours', {
        id: 'estimated_hours',
        header: 'Est. Hours',
        enableColumnFilter: false,
        cell: (ctx) => ctx.getValue() ? `${ctx.getValue()}h` : '-',
    }),
    helper.accessor('milestones_count', {
        id: 'milestones_count',
        header: 'Milestones',
        enableColumnFilter: false,
        cell: (ctx) => ctx.getValue() ?? 0,
    }),
    createDateColumn<ProjectTemplate>('created_at', 'Created'),
];

const routes = {
    fetch: fetchRoute,
    destroy: destroyRoute,
    destroyBulk,
    show,
    create,
};

export default function ProjectTemplateIndex() {
    return (
        <IndexPage<ProjectTemplate>
            title="Project Templates"
            description="Reusable project structures with preset milestones"
            addLabel="New Template"
            columns={columns}
            routes={routes}
        />
    );
}

ProjectTemplateIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
