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
} from '@/routes/backoffice/proposal-template';

type ProposalTemplate = {
    id: number;
    name: string;
    category: string | null;
    created_at: string;
    updated_at: string;
};

const helper = createColumnHelper<ProposalTemplate>();

const columns: ColumnDef<ProposalTemplate, any>[] = [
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
        cell: (ctx) => ctx.getValue() ?? '-',
    }),
    createDateColumn<ProposalTemplate>('created_at', 'Created'),
];

const routes = {
    fetch: fetchRoute,
    destroy: destroyRoute,
    destroyBulk,
    show,
    create,
};

export default function ProposalTemplateIndex() {
    return (
        <IndexPage<ProposalTemplate>
            title="Proposal Templates"
            description="Reusable proposal templates with pre-filled items"
            addLabel="New Template"
            columns={columns}
            routes={routes}
        />
    );
}

ProposalTemplateIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
