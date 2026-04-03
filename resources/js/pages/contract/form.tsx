import { router, useForm } from '@inertiajs/react';
import { Copy, LoaderCircle, Send } from 'lucide-react';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { CurrencyInput } from '@/components/currency-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { FormResponse } from '@/lib/constant';
import { index, store, update, markAsSent } from '@/routes/backoffice/contract';
import type { Contract } from '@/types/contract';

type ClientOption = { id: number; name: string };
type LinkOption = { id: number; label: string; client_id: number };

type Props = {
    contract?: Contract;
    clients?: ClientOption[];
    proposals?: LinkOption[];
    projects?: LinkOption[];
    prefill?: Record<string, any>;
};

const formatCurrency = (value: number | null) => {
    if (!value && value !== 0) return '-';
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);
};

const statusColors: Record<string, string> = {
    draft: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    sent: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    viewed: 'bg-purple-50 text-purple-700 ring-purple-700/10',
    signed: 'bg-green-50 text-green-700 ring-green-600/20',
};

export default function ContractForm({ contract, clients = [], proposals = [], projects = [], prefill }: Props) {
    const initial = contract ?? prefill;

    const { data, setData, post, put, errors, processing } = useForm({
        code: initial?.code ?? '',
        client_id: initial?.client_id ?? '',
        proposal_id: initial?.proposal_id ?? '',
        project_id: initial?.project_id ?? '',
        title: initial?.title ?? '',
        scope: initial?.scope ?? '',
        deliverables: initial?.deliverables ?? '',
        timeline: initial?.timeline ?? '',
        payment_terms: initial?.payment_terms ?? '',
        total_value: initial?.total_value ?? '',
        start_date: initial?.start_date ?? '',
        end_date: initial?.end_date ?? '',
    });

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (contract) {
            put(update(contract.id).url, FormResponse);
        } else {
            post(store().url, FormResponse);
        }
    };

    const handleMarkAsSent = () => {
        if (!contract) return;
        router.post(markAsSent(contract.id).url, {}, FormResponse);
    };

    const handleCopyUrl = () => {
        if (!contract) return;
        navigator.clipboard.writeText(`${window.location.origin}/c/${contract.token}`);
        toast.success('Public URL copied to clipboard');
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                    <h1 className="text-xl font-semibold">
                        {contract ? 'Edit Contract' : 'New Contract / SOW'}
                    </h1>
                    {contract && (
                        <div className="flex items-center gap-2">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${statusColors[contract.status] ?? ''}`}>
                                {contract.status}
                            </span>
                            {contract.status === 'draft' && (
                                <Button type="button" variant="outline" size="sm" onClick={handleMarkAsSent}>
                                    <Send className="size-3.5" /> Mark as Sent
                                </Button>
                            )}
                            {contract.status !== 'draft' && (
                                <Button type="button" variant="outline" size="sm" onClick={handleCopyUrl}>
                                    <Copy className="size-3.5" /> Copy URL
                                </Button>
                            )}
                        </div>
                    )}
                </div>

                <form onSubmit={onSubmit} className="space-y-6">
                    {/* Header */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="flex flex-col gap-1.5">
                            <Label>Code</Label>
                            <Input value={data.code} onChange={(e) => setData('code', e.target.value)} placeholder="CTR-0001" />
                            <InputError message={errors?.code} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Client</Label>
                            <Select value={String(data.client_id)} onValueChange={(v) => setData('client_id', v as any)}>
                                <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                                <SelectContent>
                                    {clients.map((c) => (
                                        <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors?.client_id} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Title</Label>
                            <Input value={data.title} onChange={(e) => setData('title', e.target.value)} placeholder="e.g. Website Redesign Contract" />
                            <InputError message={errors?.title} />
                        </div>
                    </div>

                    {/* Links */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label>Linked Proposal (optional)</Label>
                            <Select value={data.proposal_id ? String(data.proposal_id) : ''} onValueChange={(v) => setData('proposal_id', v as any)}>
                                <SelectTrigger><SelectValue placeholder="Link to proposal" /></SelectTrigger>
                                <SelectContent>
                                    {proposals.map((p) => (
                                        <SelectItem key={p.id} value={String(p.id)}>{p.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors?.proposal_id} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Linked Project (optional)</Label>
                            <Select value={data.project_id ? String(data.project_id) : ''} onValueChange={(v) => setData('project_id', v as any)}>
                                <SelectTrigger><SelectValue placeholder="Link to project" /></SelectTrigger>
                                <SelectContent>
                                    {projects.map((p) => (
                                        <SelectItem key={p.id} value={String(p.id)}>{p.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors?.project_id} />
                        </div>
                    </div>

                    {/* Dates & Value */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="flex flex-col gap-1.5">
                            <Label>Start Date</Label>
                            <Input type="date" value={data.start_date} onChange={(e) => setData('start_date', e.target.value)} />
                            <InputError message={errors?.start_date} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>End Date</Label>
                            <Input type="date" value={data.end_date} onChange={(e) => setData('end_date', e.target.value)} />
                            <InputError message={errors?.end_date} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Contract Value (IDR)</Label>
                            <CurrencyInput value={data.total_value} onValueChange={(v) => setData('total_value', v)} placeholder="0" />
                            <InputError message={errors?.total_value} />
                        </div>
                    </div>

                    {/* Content sections */}
                    <div className="flex flex-col gap-1.5">
                        <Label>Scope of Work</Label>
                        <Textarea rows={5} value={data.scope} onChange={(e) => setData('scope', e.target.value)} placeholder="Describe the scope of work..." />
                        <InputError message={errors?.scope} />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>Deliverables</Label>
                        <Textarea rows={5} value={data.deliverables} onChange={(e) => setData('deliverables', e.target.value)} placeholder="List all deliverables..." />
                        <InputError message={errors?.deliverables} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label>Timeline</Label>
                            <Textarea rows={4} value={data.timeline} onChange={(e) => setData('timeline', e.target.value)} placeholder="Project timeline and milestones..." />
                            <InputError message={errors?.timeline} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Payment Terms</Label>
                            <Textarea rows={4} value={data.payment_terms} onChange={(e) => setData('payment_terms', e.target.value)} placeholder="Payment schedule and terms..." />
                            <InputError message={errors?.payment_terms} />
                        </div>
                    </div>

                    {/* Signed info (read-only) */}
                    {contract?.signed_at && (
                        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                            <p className="text-sm font-medium text-green-800">
                                Signed by {contract.signed_by} on{' '}
                                {new Date(contract.signed_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}
                            </p>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <Button type="button" variant="outline" onClick={() => router.visit(index().url)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing && <LoaderCircle className="size-4 animate-spin" />}
                            Save
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}

ContractForm.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
