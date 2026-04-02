import { ExternalLink, Receipt } from 'lucide-react';

import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import PortalLayout from '@/layouts/portal-layout';
import type { PortalClient, PortalInvoice } from '@/types/portal';

const statusColors: Record<string, string> = {
    sent: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    viewed: 'bg-yellow-50 text-yellow-700 ring-yellow-600/20',
    paid: 'bg-green-50 text-green-700 ring-green-600/20',
    cancelled: 'bg-red-50 text-red-700 ring-red-600/10',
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
    invoices: PortalInvoice[];
};

export default function PortalInvoices({ invoices }: Props) {
    return (
        <div className="flex flex-col gap-6">
            <div>
                <h1 className="text-xl font-semibold">Invoices</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    All invoices issued to your account.
                </p>
            </div>

            {invoices.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed py-16 text-muted-foreground">
                    <Receipt className="size-8" />
                    <p className="text-sm">No invoices yet.</p>
                </div>
            ) : (
                <div className="rounded-xl border bg-card shadow-sm">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Code</TableHead>
                                <TableHead>Title</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Issue Date</TableHead>
                                <TableHead>Due Date</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                                <TableHead className="w-[60px]" />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {invoices.map((inv) => (
                                <TableRow key={inv.id}>
                                    <TableCell className="font-medium">{inv.code}</TableCell>
                                    <TableCell>{inv.title}</TableCell>
                                    <TableCell>
                                        <span
                                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${statusColors[inv.status] ?? ''}`}
                                        >
                                            {inv.is_overdue ? 'overdue' : inv.status}
                                        </span>
                                    </TableCell>
                                    <TableCell>{formatDate(inv.issue_date)}</TableCell>
                                    <TableCell>
                                        <span className={inv.is_overdue ? 'font-medium text-red-600' : ''}>
                                            {formatDate(inv.due_date)}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-right font-medium tabular-nums">
                                        {formatCurrency(inv.total)}
                                    </TableCell>
                                    <TableCell>
                                        <a
                                            href={`/i/${inv.token}`}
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

PortalInvoices.layout = (page: React.ReactNode) => <PortalLayout>{page}</PortalLayout>;
