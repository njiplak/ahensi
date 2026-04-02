import { ExternalLink, FileText } from 'lucide-react';

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import PortalLayout from '@/layouts/portal-layout';
import type { PortalClient, PortalProposal } from '@/types/portal';

const statusColors: Record<string, string> = {
    sent: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    viewed: 'bg-yellow-50 text-yellow-700 ring-yellow-600/20',
    accepted: 'bg-green-50 text-green-700 ring-green-600/20',
    rejected: 'bg-red-50 text-red-700 ring-red-600/10',
};

function formatDate(date: string | null): string {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatCurrency(amount: number | null): string {
    if (amount === null || amount === undefined) return '-';
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

type Props = {
    client: PortalClient;
    token: string;
    proposals: PortalProposal[];
};

export default function PortalProposals({ proposals }: Props) {
    return (
        <div className="flex flex-col gap-6">
            <div>
                <h1 className="text-xl font-semibold">Proposals</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    All proposals sent to your account.
                </p>
            </div>

            {proposals.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed py-16 text-muted-foreground">
                    <FileText className="size-8" />
                    <p className="text-sm">No proposals yet.</p>
                </div>
            ) : (
                <div className="rounded-xl border bg-card shadow-sm">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Code</TableHead>
                                <TableHead>Title</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Valid Until</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                                <TableHead className="w-[60px]" />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {proposals.map((prop) => (
                                <TableRow key={prop.id}>
                                    <TableCell className="font-medium">{prop.code}</TableCell>
                                    <TableCell>{prop.title}</TableCell>
                                    <TableCell>
                                        <span
                                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${statusColors[prop.status] ?? ''}`}
                                        >
                                            {prop.status}
                                        </span>
                                    </TableCell>
                                    <TableCell>{formatDate(prop.created_at)}</TableCell>
                                    <TableCell>{formatDate(prop.valid_until)}</TableCell>
                                    <TableCell className="text-right font-medium tabular-nums">
                                        {formatCurrency(prop.total)}
                                    </TableCell>
                                    <TableCell>
                                        <a
                                            href={`/p/${prop.token}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                                        >
                                            View <ExternalLink className="size-3" />
                                        </a>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
        </div>
    );
}

PortalProposals.layout = (page: React.ReactNode) => <PortalLayout>{page}</PortalLayout>;
