import { router, useForm } from '@inertiajs/react';
import { Check, Download, LoaderCircle, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { accept, reject, pdf } from '@/routes/public/proposal';
import type { Proposal } from '@/types/proposal';

type Props = {
    proposal: Proposal;
};

const formatCurrency = (value: number | null | undefined) => {
    if (!value && value !== 0) return '-';
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(Number(value));
};

const formatDate = (date: string | null | undefined) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    });
};

export default function ProposalPublic({ proposal }: Props) {
    const [showReject, setShowReject] = useState(false);
    const { data, setData, post, processing } = useForm({ rejection_reason: '' });

    const canRespond = proposal.status === 'sent' || proposal.status === 'viewed';

    const handleAccept = () => {
        router.post(accept(proposal.token).url, {}, {
            onSuccess: () => toast.success('Proposal accepted!'),
            onError: () => toast.error('Something went wrong'),
        });
    };

    const handleReject = (e: React.FormEvent) => {
        e.preventDefault();
        post(reject(proposal.token).url, {
            onSuccess: () => toast.success('Response submitted'),
            onError: () => toast.error('Something went wrong'),
        });
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-8 rounded-xl border bg-white p-6 shadow-sm sm:p-8">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">{proposal.title}</h1>
                            <p className="mt-1 text-sm text-gray-500">{proposal.code}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <StatusBadge status={proposal.status} />
                            <a href={pdf(proposal.token).url}>
                                <Button variant="outline" size="sm">
                                    <Download className="size-3.5" /> PDF
                                </Button>
                            </a>
                        </div>
                    </div>

                    <div className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                        <div>
                            <span className="text-gray-500">Client</span>
                            <p className="font-medium">{proposal.client?.name}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">Date</span>
                            <p className="font-medium">{formatDate(proposal.created_at)}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">Valid Until</span>
                            <p className="font-medium">{formatDate(proposal.valid_until)}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">Total</span>
                            <p className="text-lg font-bold text-gray-900">
                                {formatCurrency(proposal.total)}
                            </p>
                        </div>
                    </div>

                    {proposal.summary && (
                        <div className="mt-6 rounded-lg bg-gray-50 p-4">
                            <p className="whitespace-pre-wrap text-sm text-gray-700">
                                {proposal.summary}
                            </p>
                        </div>
                    )}
                </div>

                {/* Line Items */}
                <div className="mb-8 rounded-xl border bg-white shadow-sm">
                    <div className="border-b px-6 py-4">
                        <h2 className="font-semibold text-gray-900">Scope of Work</h2>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-gray-50 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                                    <th className="px-6 py-3 w-10">#</th>
                                    <th className="px-6 py-3">Item</th>
                                    <th className="px-6 py-3">Unit</th>
                                    <th className="px-6 py-3 text-right">Qty</th>
                                    <th className="px-6 py-3 text-right">Rate</th>
                                    <th className="px-6 py-3 text-right">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {proposal.items?.map((item, idx) => (
                                    <tr key={item.id}>
                                        <td className="px-6 py-4 text-gray-500">{idx + 1}</td>
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-gray-900">{item.title}</div>
                                            {item.description && (
                                                <div className="mt-0.5 text-xs text-gray-500">
                                                    {item.description}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 capitalize text-gray-600">
                                            {item.unit.replace('_', ' ')}
                                        </td>
                                        <td className="px-6 py-4 text-right text-gray-600">
                                            {Number(item.quantity) === Math.floor(Number(item.quantity))
                                                ? Number(item.quantity)
                                                : Number(item.quantity).toFixed(2)}
                                        </td>
                                        <td className="px-6 py-4 text-right text-gray-600">
                                            {formatCurrency(Number(item.unit_price))}
                                        </td>
                                        <td className="px-6 py-4 text-right font-medium text-gray-900">
                                            {formatCurrency(Number(item.quantity) * Number(item.unit_price))}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Totals */}
                    <div className="border-t px-6 py-4">
                        <div className="ml-auto max-w-xs space-y-2">
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Subtotal</span>
                                <span className="font-medium">
                                    {formatCurrency(proposal.subtotal)}
                                </span>
                            </div>
                            {proposal.discount_amount != null && proposal.discount_amount > 0 && (
                                <div className="flex justify-between text-sm text-red-600">
                                    <span>
                                        Discount
                                        {proposal.discount_type === 'percentage' &&
                                            ` (${proposal.discount_value}%)`}
                                    </span>
                                    <span>-{formatCurrency(proposal.discount_amount)}</span>
                                </div>
                            )}
                            {proposal.tax_amount != null && proposal.tax_amount > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">
                                        Tax (PPN {proposal.tax_rate}%)
                                    </span>
                                    <span>{formatCurrency(proposal.tax_amount)}</span>
                                </div>
                            )}
                            <div className="flex justify-between border-t pt-2 text-lg font-bold">
                                <span>Total</span>
                                <span>{formatCurrency(proposal.total)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Terms */}
                {proposal.terms && (
                    <div className="mb-8 rounded-xl border bg-white p-6 shadow-sm">
                        <h2 className="mb-3 font-semibold text-gray-900">Terms & Conditions</h2>
                        <p className="whitespace-pre-wrap text-sm text-gray-600">
                            {proposal.terms}
                        </p>
                    </div>
                )}

                {/* Accept / Reject */}
                {canRespond && (
                    <div className="rounded-xl border bg-white p-6 shadow-sm">
                        <h2 className="mb-4 font-semibold text-gray-900">Your Response</h2>

                        {!showReject ? (
                            <div className="flex flex-col gap-3 sm:flex-row">
                                <Button
                                    onClick={handleAccept}
                                    className="bg-green-600 hover:bg-green-700"
                                >
                                    <Check className="size-4" /> Accept Proposal
                                </Button>
                                <Button
                                    variant="outline"
                                    className="text-red-600 hover:text-red-700"
                                    onClick={() => setShowReject(true)}
                                >
                                    <X className="size-4" /> Decline
                                </Button>
                            </div>
                        ) : (
                            <form onSubmit={handleReject} className="space-y-3">
                                <Textarea
                                    rows={3}
                                    value={data.rejection_reason}
                                    onChange={(e) => setData('rejection_reason', e.target.value)}
                                    placeholder="Could you share why? (optional)"
                                />
                                <div className="flex gap-2">
                                    <Button
                                        type="submit"
                                        variant="destructive"
                                        disabled={processing}
                                    >
                                        {processing && (
                                            <LoaderCircle className="size-4 animate-spin" />
                                        )}
                                        Confirm Decline
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setShowReject(false)}
                                    >
                                        Cancel
                                    </Button>
                                </div>
                            </form>
                        )}
                    </div>
                )}

                {/* Status messages for resolved proposals */}
                {proposal.status === 'accepted' && (
                    <div className="rounded-xl border border-green-200 bg-green-50 p-6 text-center">
                        <Check className="mx-auto mb-2 size-8 text-green-600" />
                        <p className="font-semibold text-green-800">Proposal Accepted</p>
                        <p className="mt-1 text-sm text-green-600">
                            Accepted on {formatDate(proposal.accepted_at)}
                        </p>
                    </div>
                )}

                {proposal.status === 'rejected' && (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
                        <X className="mx-auto mb-2 size-8 text-red-600" />
                        <p className="font-semibold text-red-800">Proposal Declined</p>
                        <p className="mt-1 text-sm text-red-600">
                            Declined on {formatDate(proposal.rejected_at)}
                        </p>
                        {proposal.rejection_reason && (
                            <p className="mt-2 text-sm text-red-700">
                                Reason: {proposal.rejection_reason}
                            </p>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

function StatusBadge({ status }: { status: string }) {
    const colors: Record<string, string> = {
        draft: 'bg-gray-100 text-gray-700',
        sent: 'bg-blue-100 text-blue-700',
        viewed: 'bg-purple-100 text-purple-700',
        accepted: 'bg-green-100 text-green-700',
        rejected: 'bg-red-100 text-red-700',
        expired: 'bg-orange-100 text-orange-700',
    };

    return (
        <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${colors[status] ?? ''}`}>
            {status.replace('_', ' ')}
        </span>
    );
}
