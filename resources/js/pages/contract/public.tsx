import { useForm } from '@inertiajs/react';
import { Check, Download, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { sign, pdf } from '@/routes/public/contract';
import type { Contract } from '@/types/contract';

type Props = { contract: Contract };

const formatDate = (date: string | null | undefined) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' });
};

const formatCurrency = (value: number | null) => {
    if (!value && value !== 0) return '-';
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
};

export default function ContractPublic({ contract }: Props) {
    const canSign = contract.status === 'sent' || contract.status === 'viewed';
    const { data, setData, post, processing, errors } = useForm({ signed_by: '' });

    const handleSign = (e: React.FormEvent) => {
        e.preventDefault();
        post(sign(contract.token).url, {
            onSuccess: () => toast.success('Contract signed successfully!'),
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
                            <h1 className="text-2xl font-bold text-gray-900">{contract.title}</h1>
                            <p className="mt-1 text-sm text-gray-500">{contract.code}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <StatusBadge status={contract.status} />
                            <a href={pdf(contract.token).url}>
                                <Button variant="outline" size="sm">
                                    <Download className="size-3.5" /> PDF
                                </Button>
                            </a>
                        </div>
                    </div>

                    <div className="mt-6 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
                        <div>
                            <span className="text-gray-500">Client</span>
                            <p className="font-medium">{contract.client?.name}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">Start Date</span>
                            <p className="font-medium">{formatDate(contract.start_date)}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">End Date</span>
                            <p className="font-medium">{formatDate(contract.end_date)}</p>
                        </div>
                        <div>
                            <span className="text-gray-500">Value</span>
                            <p className="text-lg font-bold text-gray-900">{formatCurrency(contract.total_value)}</p>
                        </div>
                    </div>
                </div>

                {/* Content sections */}
                {contract.scope && (
                    <Section title="Scope of Work" content={contract.scope} />
                )}
                {contract.deliverables && (
                    <Section title="Deliverables" content={contract.deliverables} />
                )}
                {contract.timeline && (
                    <Section title="Timeline" content={contract.timeline} />
                )}
                {contract.payment_terms && (
                    <Section title="Payment Terms" content={contract.payment_terms} />
                )}

                {/* Sign */}
                {canSign && (
                    <div className="rounded-xl border bg-white p-6 shadow-sm">
                        <h2 className="mb-4 font-semibold text-gray-900">Sign this Contract</h2>
                        <form onSubmit={handleSign} className="space-y-3">
                            <div className="flex flex-col gap-1.5">
                                <Label>Your Full Name</Label>
                                <Input
                                    value={data.signed_by}
                                    onChange={(e) => setData('signed_by', e.target.value)}
                                    placeholder="Enter your full name to sign"
                                />
                                {errors.signed_by && <p className="text-sm text-red-600">{errors.signed_by}</p>}
                            </div>
                            <Button type="submit" className="bg-green-600 hover:bg-green-700" disabled={processing || !data.signed_by.trim()}>
                                {processing ? <LoaderCircle className="size-4 animate-spin" /> : <Check className="size-4" />}
                                Sign Contract
                            </Button>
                        </form>
                    </div>
                )}

                {contract.status === 'signed' && (
                    <div className="rounded-xl border border-green-200 bg-green-50 p-6 text-center">
                        <Check className="mx-auto mb-2 size-8 text-green-600" />
                        <p className="font-semibold text-green-800">Contract Signed</p>
                        <p className="mt-1 text-sm text-green-600">
                            Signed by {contract.signed_by} on {formatDate(contract.signed_at)}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}

function Section({ title, content }: { title: string; content: string }) {
    return (
        <div className="mb-8 rounded-xl border bg-white p-6 shadow-sm">
            <h2 className="mb-3 font-semibold text-gray-900">{title}</h2>
            <p className="whitespace-pre-wrap text-sm text-gray-600">{content}</p>
        </div>
    );
}

function StatusBadge({ status }: { status: string }) {
    const colors: Record<string, string> = {
        draft: 'bg-gray-100 text-gray-700',
        sent: 'bg-blue-100 text-blue-700',
        viewed: 'bg-purple-100 text-purple-700',
        signed: 'bg-green-100 text-green-700',
    };
    return (
        <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${colors[status] ?? ''}`}>
            {status}
        </span>
    );
}
