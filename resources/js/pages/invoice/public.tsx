import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { pdf } from '@/routes/public/invoice';
import type { Invoice } from '@/types/invoice';

type Props = {
    invoice: Invoice;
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

export default function InvoicePublic({ invoice }: Props) {
    const displayStatus = invoice.is_overdue ? 'overdue' : invoice.status;
    const statusColors: Record<string, string> = {
        draft: 'bg-gray-100 text-gray-700',
        sent: 'bg-blue-100 text-blue-700',
        viewed: 'bg-blue-100 text-blue-700',
        paid: 'bg-green-100 text-green-700',
        overdue: 'bg-red-100 text-red-700',
        cancelled: 'bg-gray-100 text-gray-400',
    };

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-8 rounded-xl border bg-white p-6 shadow-sm sm:p-8">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">INVOICE</h1>
                            <p className="mt-1 text-sm text-gray-500">{invoice.code}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${statusColors[displayStatus] ?? ''}`}>
                                {displayStatus.replace('_', ' ')}
                            </span>
                            <a href={pdf(invoice.token).url}>
                                <Button variant="outline" size="sm">
                                    <Download className="size-3.5" /> PDF
                                </Button>
                            </a>
                        </div>
                    </div>

                    <div className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                        <div>
                            <span className="text-gray-500">Bill To</span>
                            <p className="font-medium">{invoice.client?.name}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">Issue Date</span>
                            <p className="font-medium">{formatDate(invoice.issue_date)}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">Due Date</span>
                            <p className={`font-medium ${invoice.is_overdue ? 'text-red-600' : ''}`}>
                                {formatDate(invoice.due_date)}
                            </p>
                        </div>
                        <div>
                            <span className="text-gray-500">Total Due</span>
                            <p className="text-lg font-bold text-gray-900">{formatCurrency(invoice.total)}</p>
                        </div>
                    </div>

                    {invoice.project && (
                        <div className="mt-4 text-sm">
                            <span className="text-gray-500">Project: </span>
                            <span className="font-medium">{invoice.project.name} ({invoice.project.code})</span>
                        </div>
                    )}
                </div>

                {/* Line Items */}
                <div className="mb-8 rounded-xl border bg-white shadow-sm">
                    <div className="border-b px-6 py-4">
                        <h2 className="font-semibold text-gray-900">Items</h2>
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
                                {invoice.items?.map((item, idx) => (
                                    <tr key={item.id}>
                                        <td className="px-6 py-4 text-gray-500">{idx + 1}</td>
                                        <td className="px-6 py-4">
                                            <div className="font-medium text-gray-900">{item.title}</div>
                                            {item.description && <div className="mt-0.5 text-xs text-gray-500">{item.description}</div>}
                                        </td>
                                        <td className="px-6 py-4 capitalize text-gray-600">{item.unit.replace('_', ' ')}</td>
                                        <td className="px-6 py-4 text-right text-gray-600">
                                            {Number(item.quantity) === Math.floor(Number(item.quantity)) ? Number(item.quantity) : Number(item.quantity).toFixed(2)}
                                        </td>
                                        <td className="px-6 py-4 text-right text-gray-600">{formatCurrency(Number(item.unit_price))}</td>
                                        <td className="px-6 py-4 text-right font-medium text-gray-900">{formatCurrency(Number(item.quantity) * Number(item.unit_price))}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="border-t px-6 py-4">
                        <div className="ml-auto max-w-xs space-y-2">
                            <div className="flex justify-between text-sm">
                                <span className="text-gray-500">Subtotal</span>
                                <span className="font-medium">{formatCurrency(invoice.subtotal)}</span>
                            </div>
                            {invoice.discount_amount != null && invoice.discount_amount > 0 && (
                                <div className="flex justify-between text-sm text-red-600">
                                    <span>Discount{invoice.discount_type === 'percentage' && ` (${invoice.discount_value}%)`}</span>
                                    <span>-{formatCurrency(invoice.discount_amount)}</span>
                                </div>
                            )}
                            {invoice.tax_amount != null && invoice.tax_amount > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500">PPN {invoice.tax_rate}%</span>
                                    <span>{formatCurrency(invoice.tax_amount)}</span>
                                </div>
                            )}
                            <div className="flex justify-between border-t pt-2 text-lg font-bold">
                                <span>Total Due</span>
                                <span>{formatCurrency(invoice.total)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Payment Details */}
                {(invoice.bank_name || invoice.bank_account_number) && invoice.status !== 'paid' && (
                    <div className="mb-8 rounded-xl border border-blue-200 bg-blue-50 p-6 shadow-sm">
                        <h2 className="mb-4 font-semibold text-blue-900">Payment Details</h2>
                        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                            {invoice.bank_name && (
                                <div>
                                    <span className="text-blue-600">Bank</span>
                                    <p className="font-semibold text-blue-900">{invoice.bank_name}</p>
                                </div>
                            )}
                            {invoice.bank_account_name && (
                                <div>
                                    <span className="text-blue-600">Account Name</span>
                                    <p className="font-semibold text-blue-900">{invoice.bank_account_name}</p>
                                </div>
                            )}
                            {invoice.bank_account_number && (
                                <div>
                                    <span className="text-blue-600">Account Number</span>
                                    <p className="font-semibold text-blue-900">{invoice.bank_account_number}</p>
                                </div>
                            )}
                            <div>
                                <span className="text-blue-600">Transfer Amount</span>
                                <p className="text-lg font-bold text-blue-900">{formatCurrency(invoice.total)}</p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Paid confirmation */}
                {invoice.status === 'paid' && (
                    <div className="rounded-xl border border-green-200 bg-green-50 p-6 text-center">
                        <p className="text-lg font-semibold text-green-800">Payment Received</p>
                        <p className="mt-1 text-sm text-green-600">
                            Paid on {formatDate(invoice.paid_at)}
                            {invoice.payment_method && ` via ${invoice.payment_method.replace('_', ' ')}`}
                        </p>
                    </div>
                )}

                {invoice.notes && (
                    <div className="mt-8 rounded-xl border bg-white p-6 shadow-sm">
                        <h2 className="mb-3 font-semibold text-gray-900">Notes</h2>
                        <p className="whitespace-pre-wrap text-sm text-gray-600">{invoice.notes}</p>
                    </div>
                )}
            </div>
        </div>
    );
}
