import { Link, router } from '@inertiajs/react';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { Copy, FileText, FolderPlus, FolderOpen, ScrollText, Send } from 'lucide-react';
import { toast } from 'sonner';

import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import IndexPage from '@/components/index-page';
import AppLayout from '@/layouts/app-layout';
import { createDateColumn } from '@/lib/column-helpers';
import { FormResponse } from '@/lib/constant';
import { create as createContract } from '@/routes/backoffice/contract';
import { create as createInvoice } from '@/routes/backoffice/invoice';
import { create as createProject, show as showProject } from '@/routes/backoffice/project';
import {
    create,
    destroy as destroyRoute,
    destroyBulk,
    fetch as fetchRoute,
    markAsSent,
    show,
} from '@/routes/backoffice/proposal';
import type { Proposal } from '@/types/proposal';

const helper = createColumnHelper<Proposal>();

const statusColors: Record<string, string> = {
    draft: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    sent: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    viewed: 'bg-purple-50 text-purple-700 ring-purple-700/10',
    accepted: 'bg-green-50 text-green-700 ring-green-600/20',
    rejected: 'bg-red-50 text-red-700 ring-red-600/10',
    expired: 'bg-orange-50 text-orange-700 ring-orange-600/20',
};

const formatCurrency = (value: number | null | undefined) => {
    if (!value) return '-';
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(Number(value));
};

const columns: ColumnDef<Proposal, any>[] = [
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
    createDateColumn<Proposal>('created_at'),
];

const routes = { fetch: fetchRoute, destroy: destroyRoute, destroyBulk, show, create };

export default function ProposalIndex() {
    const handleCopyUrl = (row: Proposal) => {
        const url = `${window.location.origin}/p/${row.token}`;
        navigator.clipboard.writeText(url);
        toast.success('Public URL copied to clipboard');
    };

    const handleMarkAsSent = (row: Proposal) => {
        router.post(markAsSent(row.id).url, {}, FormResponse);
    };

    return (
        <IndexPage<Proposal>
            title="Proposal Management"
            description="Create and manage client proposals"
            addLabel="New Proposal"
            columns={columns}
            routes={routes}
            actionExtras={(row) => (
                <>
                    {row.status === 'draft' && (
                        <DropdownMenuItem onClick={() => handleMarkAsSent(row)}>
                            <Send /> Mark as Sent
                        </DropdownMenuItem>
                    )}
                    {row.status === 'accepted' && (
                        <>
                            <DropdownMenuItem onClick={() => router.visit(createContract({ query: { proposal_id: row.id } }).url)}>
                                <ScrollText /> Create Contract
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => router.visit(createInvoice({ query: { proposal_id: row.id } }).url)}>
                                <FileText /> Create Invoice
                            </DropdownMenuItem>
                            {row.project ? (
                                <DropdownMenuItem onClick={() => router.visit(showProject(row.project!.id).url)}>
                                    <FolderOpen /> View Project
                                </DropdownMenuItem>
                            ) : (
                                <DropdownMenuItem onClick={() => router.visit(createProject({ query: { proposal_id: row.id } }).url)}>
                                    <FolderPlus /> Create Project
                                </DropdownMenuItem>
                            )}
                        </>
                    )}
                    {row.status !== 'draft' && (
                        <DropdownMenuItem onClick={() => handleCopyUrl(row)}>
                            <Copy /> Copy Public URL
                        </DropdownMenuItem>
                    )}
                </>
            )}
        />
    );
}

ProposalIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
