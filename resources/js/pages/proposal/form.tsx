import { router, useForm } from '@inertiajs/react';
import { ChevronDown, ChevronUp, Clock, Copy, History, LoaderCircle, Plus, Send, Trash } from 'lucide-react';
import { useMemo, useState } from 'react';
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
import { index, store, update, markAsSent } from '@/routes/backoffice/proposal';
import type { Proposal, ProposalItem, ProposalVersion } from '@/types/proposal';

type ServiceOption = {
    id: number;
    name: string;
    description: string | null;
    base_price: number | null;
    pricing_unit: string;
};

type ClientOption = { id: number; name: string };
type LeadOption = { id: number; company_name: string; status: string };

type Props = {
    proposal?: Proposal;
    clients?: ClientOption[];
    leads?: LeadOption[];
    services?: ServiceOption[];
    avgCostRate?: number;
};

type ItemForm = {
    service_id: number | string | null;
    title: string;
    description: string;
    quantity: number | string;
    unit: string;
    unit_price: number | string;
    estimated_hours: number | string;
    cost_rate: number | string;
    sort_order: number;
};

const emptyItem = (defaultCostRate: number = 0): ItemForm => ({
    service_id: null,
    title: '',
    description: '',
    quantity: 1,
    unit: 'project',
    unit_price: 0,
    estimated_hours: '',
    cost_rate: defaultCostRate || '',
    sort_order: 0,
});

const formatCurrency = (value: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(value);

const formatDate = (date: string | null | undefined) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export default function ProposalForm({ proposal, clients = [], leads = [], services = [], avgCostRate = 0 }: Props) {
    const [expandedVersion, setExpandedVersion] = useState<number | null>(null);

    const initialItems: ItemForm[] =
        proposal?.items && proposal.items.length > 0
            ? proposal.items.map((item) => ({
                  service_id: item.service_id,
                  title: item.title,
                  description: item.description ?? '',
                  quantity: item.quantity,
                  unit: item.unit,
                  unit_price: item.unit_price,
                  estimated_hours: item.estimated_hours ?? '',
                  cost_rate: item.cost_rate ?? '',
                  sort_order: item.sort_order,
              }))
            : [emptyItem(avgCostRate)];

    const { data, setData, post, put, errors, processing } = useForm<{
        code: string;
        client_id: number | string;
        lead_id: number | string;
        title: string;
        summary: string;
        valid_until: string;
        terms: string;
        notes: string;
        discount_type: string;
        discount_value: number | string;
        tax_rate: number | string;
        currency: string;
        items: ItemForm[];
    }>(
        proposal
            ? {
                  code: proposal.code,
                  client_id: proposal.client_id,
                  lead_id: proposal.lead_id ?? '',
                  title: proposal.title,
                  summary: proposal.summary ?? '',
                  valid_until: proposal.valid_until ?? '',
                  terms: proposal.terms ?? '',
                  notes: proposal.notes ?? '',
                  discount_type: proposal.discount_type,
                  discount_value: proposal.discount_value,
                  tax_rate: proposal.tax_rate,
                  currency: proposal.currency ?? 'IDR',
                  items: initialItems,
              }
            : {
                  code: '',
                  client_id: '',
                  lead_id: '',
                  title: '',
                  summary: '',
                  valid_until: '',
                  terms: '',
                  notes: '',
                  discount_type: 'none',
                  discount_value: 0,
                  tax_rate: 11,
                  currency: 'IDR',
                  items: [emptyItem(avgCostRate)],
              },
    );

    const calculations = useMemo(() => {
        const subtotal = data.items.reduce(
            (sum, item) => sum + Number(item.quantity || 0) * Number(item.unit_price || 0),
            0,
        );
        const discountAmount =
            data.discount_type === 'percentage'
                ? subtotal * Number(data.discount_value || 0) / 100
                : data.discount_type === 'fixed'
                  ? Number(data.discount_value || 0)
                  : 0;
        const taxAmount = (subtotal - discountAmount) * Number(data.tax_rate || 0) / 100;
        const total = subtotal - discountAmount + taxAmount;

        const totalEstimatedHours = data.items.reduce(
            (sum, item) => sum + Number(item.estimated_hours || 0),
            0,
        );
        const totalEstimatedCost = data.items.reduce(
            (sum, item) => sum + Number(item.estimated_hours || 0) * Number(item.cost_rate || 0),
            0,
        );
        const estimatedMargin = total - totalEstimatedCost;
        const estimatedMarginPct = total > 0 ? (estimatedMargin / total) * 100 : 0;

        return { subtotal, discountAmount, taxAmount, total, totalEstimatedHours, totalEstimatedCost, estimatedMargin, estimatedMarginPct };
    }, [data.items, data.discount_type, data.discount_value, data.tax_rate]);

    const updateItem = (idx: number, field: keyof ItemForm, value: any) => {
        const items = [...data.items];
        items[idx] = { ...items[idx], [field]: value };
        setData('items', items);
    };

    const addItem = () => {
        setData('items', [...data.items, emptyItem(avgCostRate)]);
    };

    const removeItem = (idx: number) => {
        if (data.items.length <= 1) return;
        setData('items', data.items.filter((_, i) => i !== idx));
    };

    const addFromService = (service: ServiceOption) => {
        const newItem: ItemForm = {
            service_id: service.id,
            title: service.name,
            description: service.description ?? '',
            quantity: 1,
            unit: service.pricing_unit,
            unit_price: service.base_price ?? 0,
            estimated_hours: '',
            cost_rate: avgCostRate || '',
            sort_order: data.items.length,
        };
        setData('items', [...data.items, newItem]);
    };

    const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (proposal) {
            put(update(proposal.id).url, FormResponse);
        } else {
            post(store().url, FormResponse);
        }
    };

    const handleMarkAsSent = () => {
        if (!proposal) return;
        router.post(markAsSent(proposal.id).url, {}, FormResponse);
    };

    const handleCopyUrl = () => {
        if (!proposal) return;
        const url = `${window.location.origin}/p/${proposal.token}`;
        navigator.clipboard.writeText(url);
        toast.success('Public URL copied to clipboard');
    };

    const hasEffortData = calculations.totalEstimatedHours > 0;
    const hasCostData = calculations.totalEstimatedCost > 0;
    const versions = proposal?.versions ?? [];

    return (
        <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                    <h1 className="text-xl font-semibold">
                        {proposal ? 'Edit Proposal' : 'New Proposal'}
                    </h1>
                    {proposal && (
                        <div className="flex items-center gap-2">
                            <span
                                className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
                                    {
                                        draft: 'bg-gray-50 text-gray-600 ring-gray-500/10',
                                        sent: 'bg-blue-50 text-blue-700 ring-blue-700/10',
                                        viewed: 'bg-purple-50 text-purple-700 ring-purple-700/10',
                                        accepted: 'bg-green-50 text-green-700 ring-green-600/20',
                                        rejected: 'bg-red-50 text-red-700 ring-red-600/10',
                                    }[proposal.status] ?? ''
                                }`}
                            >
                                {proposal.status.replace('_', ' ')}
                            </span>
                            {proposal.status === 'draft' && (
                                <Button type="button" variant="outline" size="sm" onClick={handleMarkAsSent}>
                                    <Send className="size-3.5" /> Mark as Sent
                                </Button>
                            )}
                            {proposal.status !== 'draft' && (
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
                            <Input
                                value={data.code}
                                onChange={(e) => setData('code', e.target.value)}
                                placeholder="PRP-0001"
                            />
                            <InputError message={errors?.code} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Client</Label>
                            <Select
                                value={String(data.client_id)}
                                onValueChange={(v) => setData('client_id', v as any)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select client" />
                                </SelectTrigger>
                                <SelectContent>
                                    {clients.map((c) => (
                                        <SelectItem key={c.id} value={String(c.id)}>
                                            {c.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors?.client_id} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Lead (optional)</Label>
                            <Select
                                value={data.lead_id ? String(data.lead_id) : ''}
                                onValueChange={(v) => setData('lead_id', v as any)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Link to lead" />
                                </SelectTrigger>
                                <SelectContent>
                                    {leads.map((l) => (
                                        <SelectItem key={l.id} value={String(l.id)}>
                                            {l.company_name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors?.lead_id} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="flex flex-col gap-1.5">
                            <Label>Title</Label>
                            <Input
                                value={data.title}
                                onChange={(e) => setData('title', e.target.value)}
                                placeholder="e.g. Website Redesign Proposal"
                            />
                            <InputError message={errors?.title} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Valid Until</Label>
                            <Input
                                type="date"
                                value={data.valid_until}
                                onChange={(e) => setData('valid_until', e.target.value)}
                            />
                            <InputError message={errors?.valid_until} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Currency</Label>
                            <Select
                                value={data.currency}
                                onValueChange={(v) => setData('currency', v)}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="IDR">IDR</SelectItem>
                                    <SelectItem value="USD">USD</SelectItem>
                                    <SelectItem value="SGD">SGD</SelectItem>
                                    <SelectItem value="AUD">AUD</SelectItem>
                                    <SelectItem value="EUR">EUR</SelectItem>
                                    <SelectItem value="GBP">GBP</SelectItem>
                                    <SelectItem value="MYR">MYR</SelectItem>
                                </SelectContent>
                            </Select>
                            <InputError message={errors?.currency} />
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>Summary</Label>
                        <Textarea
                            rows={3}
                            value={data.summary}
                            onChange={(e) => setData('summary', e.target.value)}
                            placeholder="Executive summary / opening pitch..."
                        />
                        <InputError message={errors?.summary} />
                    </div>

                    {/* Line Items */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <Label className="text-base font-semibold">Line Items</Label>
                            <div className="flex gap-2">
                                {services.length > 0 && (
                                    <Select onValueChange={(v) => {
                                        const svc = services.find((s) => String(s.id) === v);
                                        if (svc) addFromService(svc);
                                    }}>
                                        <SelectTrigger className="w-auto">
                                            <SelectValue placeholder="Add from catalog" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {services.map((s) => (
                                                <SelectItem key={s.id} value={String(s.id)}>
                                                    {s.name} — {formatCurrency(Number(s.base_price ?? 0))}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                )}
                                <Button type="button" variant="outline" size="sm" onClick={addItem}>
                                    <Plus className="size-3.5" /> Add Item
                                </Button>
                            </div>
                        </div>
                        <InputError message={errors?.items} />

                        <div className="rounded-lg border">
                            <div className="hidden grid-cols-[1fr_1.5fr_70px_90px_120px_90px_90px_120px_40px] gap-2 border-b bg-muted/50 p-3 text-xs font-medium text-muted-foreground sm:grid">
                                <span>Title</span>
                                <span>Description</span>
                                <span>Qty</span>
                                <span>Unit</span>
                                <span className="text-right">Rate</span>
                                <span className="text-right">Est. Hrs</span>
                                <span className="text-right">Cost/Hr</span>
                                <span className="text-right">Amount</span>
                                <span></span>
                            </div>

                            {data.items.map((item, idx) => {
                                const lineTotal = Number(item.quantity || 0) * Number(item.unit_price || 0);
                                return (
                                    <div
                                        key={idx}
                                        className="grid grid-cols-1 gap-2 border-b p-3 last:border-b-0 sm:grid-cols-[1fr_1.5fr_70px_90px_120px_90px_90px_120px_40px] sm:items-start"
                                    >
                                        <div>
                                            <Input
                                                value={item.title}
                                                onChange={(e) => updateItem(idx, 'title', e.target.value)}
                                                placeholder="Item name"
                                                className="text-sm"
                                            />
                                            <InputError message={(errors as any)?.[`items.${idx}.title`]} />
                                        </div>
                                        <div>
                                            <Input
                                                value={item.description}
                                                onChange={(e) => updateItem(idx, 'description', e.target.value)}
                                                placeholder="Description"
                                                className="text-sm"
                                            />
                                        </div>
                                        <div>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                min="0.01"
                                                value={item.quantity}
                                                onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                                                className="text-sm"
                                            />
                                        </div>
                                        <div>
                                            <Select
                                                value={item.unit}
                                                onValueChange={(v) => updateItem(idx, 'unit', v)}
                                            >
                                                <SelectTrigger className="text-sm">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="project">Project</SelectItem>
                                                    <SelectItem value="hour">Hour</SelectItem>
                                                    <SelectItem value="month">Month</SelectItem>
                                                    <SelectItem value="page">Page</SelectItem>
                                                    <SelectItem value="post">Post</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div>
                                            <CurrencyInput
                                                value={item.unit_price}
                                                onValueChange={(v) => updateItem(idx, 'unit_price', v)}
                                                className="text-sm"
                                            />
                                        </div>
                                        <div>
                                            <Input
                                                type="number"
                                                step="0.5"
                                                min="0"
                                                value={item.estimated_hours}
                                                onChange={(e) => updateItem(idx, 'estimated_hours', e.target.value)}
                                                placeholder="hrs"
                                                className="text-right text-sm"
                                            />
                                        </div>
                                        <div>
                                            <CurrencyInput
                                                value={item.cost_rate}
                                                onValueChange={(v) => updateItem(idx, 'cost_rate', v)}
                                                placeholder="cost/hr"
                                                className="text-sm"
                                            />
                                        </div>
                                        <div className="flex items-center justify-end text-sm font-medium">
                                            {formatCurrency(lineTotal)}
                                        </div>
                                        <div className="flex items-center">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-8 text-red-500 hover:text-red-600"
                                                onClick={() => removeItem(idx)}
                                                disabled={data.items.length <= 1}
                                            >
                                                <Trash className="size-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Totals + Cost Estimation */}
                    <div className="flex flex-col gap-4 sm:flex-row sm:justify-end">
                        {/* Cost of Delivery Estimation */}
                        {(hasEffortData || hasCostData) && (
                            <div className="w-full max-w-sm space-y-2 rounded-lg border bg-muted/30 p-4">
                                <div className="flex items-center gap-1.5 text-sm font-semibold">
                                    <Clock className="size-3.5" />
                                    Effort & Cost Estimation
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Total Est. Hours</span>
                                    <span className="font-medium">{calculations.totalEstimatedHours.toFixed(1)}h</span>
                                </div>
                                {hasCostData && (
                                    <>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">Est. Internal Cost</span>
                                            <span className="font-medium">{formatCurrency(calculations.totalEstimatedCost)}</span>
                                        </div>
                                        <div className="flex justify-between border-t pt-2 text-sm">
                                            <span className="text-muted-foreground">Est. Margin</span>
                                            <span className={`font-semibold ${
                                                calculations.estimatedMarginPct >= 30
                                                    ? 'text-green-600'
                                                    : calculations.estimatedMarginPct >= 10
                                                      ? 'text-orange-600'
                                                      : 'text-red-600'
                                            }`}>
                                                {formatCurrency(calculations.estimatedMargin)} ({calculations.estimatedMarginPct.toFixed(1)}%)
                                            </span>
                                        </div>
                                    </>
                                )}
                            </div>
                        )}

                        {/* Financial Totals */}
                        <div className="w-full max-w-sm space-y-2 rounded-lg border bg-muted/30 p-4">
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span className="font-medium">{formatCurrency(calculations.subtotal)}</span>
                            </div>

                            <div className="flex items-end gap-2">
                                <div className="flex-1">
                                    <Label className="text-xs">Discount</Label>
                                    <Select
                                        value={data.discount_type}
                                        onValueChange={(v) => setData('discount_type', v)}
                                    >
                                        <SelectTrigger className="text-sm">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="none">None</SelectItem>
                                            <SelectItem value="percentage">Percentage</SelectItem>
                                            <SelectItem value="fixed">Fixed</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                {data.discount_type !== 'none' && (
                                    <div className="w-28">
                                        {data.discount_type === 'fixed' ? (
                                            <CurrencyInput
                                                value={data.discount_value}
                                                onValueChange={(v) => setData('discount_value', v)}
                                                className="text-sm"
                                            />
                                        ) : (
                                            <Input
                                                type="number"
                                                min="0"
                                                max="100"
                                                step="0.01"
                                                value={data.discount_value}
                                                onChange={(e) => setData('discount_value', e.target.value as any)}
                                                className="text-right text-sm"
                                            />
                                        )}
                                    </div>
                                )}
                            </div>
                            {calculations.discountAmount > 0 && (
                                <div className="flex justify-between text-sm text-red-600">
                                    <span>
                                        Discount
                                        {data.discount_type === 'percentage' && ` (${data.discount_value}%)`}
                                    </span>
                                    <span>-{formatCurrency(calculations.discountAmount)}</span>
                                </div>
                            )}

                            <div className="flex items-end gap-2">
                                <div className="flex-1">
                                    <Label className="text-xs">Tax Rate (PPN)</Label>
                                </div>
                                <div className="w-28">
                                    <div className="flex items-center gap-1">
                                        <Input
                                            type="number"
                                            min="0"
                                            max="100"
                                            step="0.1"
                                            value={data.tax_rate}
                                            onChange={(e) => setData('tax_rate', e.target.value as any)}
                                            className="text-right text-sm"
                                        />
                                        <span className="text-sm text-muted-foreground">%</span>
                                    </div>
                                </div>
                            </div>
                            {calculations.taxAmount > 0 && (
                                <div className="flex justify-between text-sm">
                                    <span className="text-muted-foreground">Tax (PPN {data.tax_rate}%)</span>
                                    <span>{formatCurrency(calculations.taxAmount)}</span>
                                </div>
                            )}

                            <div className="flex justify-between border-t pt-2 text-base font-semibold">
                                <span>Total</span>
                                <span>{formatCurrency(calculations.total)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Terms & Notes */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label>Terms & Conditions</Label>
                            <Textarea
                                rows={4}
                                value={data.terms}
                                onChange={(e) => setData('terms', e.target.value)}
                                placeholder="Payment terms, revision policy..."
                            />
                            <InputError message={errors?.terms} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Internal Notes</Label>
                            <Textarea
                                rows={4}
                                value={data.notes}
                                onChange={(e) => setData('notes', e.target.value)}
                                placeholder="Internal notes (not shown to client)..."
                            />
                            <InputError message={errors?.notes} />
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => router.visit(index().url)}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing && <LoaderCircle className="size-4 animate-spin" />}
                            Save
                        </Button>
                    </div>
                </form>
            </div>

            {/* Version History */}
            {versions.length > 0 && (
                <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                    <div className="mb-3 flex items-center gap-2">
                        <History className="size-4 text-muted-foreground" />
                        <h2 className="text-base font-semibold">Version History</h2>
                        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                            {versions.length}
                        </span>
                    </div>
                    <div className="space-y-2">
                        {versions.map((version) => (
                            <div key={version.id} className="rounded-lg border">
                                <button
                                    type="button"
                                    className="flex w-full items-center justify-between p-3 text-left text-sm hover:bg-muted/30"
                                    onClick={() => setExpandedVersion(expandedVersion === version.id ? null : version.id)}
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">
                                            v{version.version}
                                        </span>
                                        <span className="font-medium">{version.snapshot.title}</span>
                                        <span className="text-muted-foreground">
                                            {formatCurrency(version.snapshot.total)}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                        <span>{version.creator?.name ?? 'System'}</span>
                                        <span>{formatDate(version.created_at)}</span>
                                        {expandedVersion === version.id ? (
                                            <ChevronUp className="size-3.5" />
                                        ) : (
                                            <ChevronDown className="size-3.5" />
                                        )}
                                    </div>
                                </button>
                                {expandedVersion === version.id && (
                                    <VersionDetail version={version} />
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

function VersionDetail({ version }: { version: ProposalVersion }) {
    const snap = version.snapshot;
    return (
        <div className="border-t px-4 py-3">
            {snap.summary && (
                <p className="mb-3 text-sm text-muted-foreground">{snap.summary}</p>
            )}
            <table className="w-full text-sm">
                <thead>
                    <tr className="border-b text-left text-xs font-medium text-muted-foreground">
                        <th className="pb-2">Item</th>
                        <th className="pb-2 text-right">Qty</th>
                        <th className="pb-2 text-right">Rate</th>
                        <th className="pb-2 text-right">Est. Hrs</th>
                        <th className="pb-2 text-right">Amount</th>
                    </tr>
                </thead>
                <tbody className="divide-y">
                    {snap.items.map((item, idx) => (
                        <tr key={idx}>
                            <td className="py-1.5">
                                <div className="font-medium">{item.title}</div>
                                {item.description && (
                                    <div className="text-xs text-muted-foreground">{item.description}</div>
                                )}
                            </td>
                            <td className="py-1.5 text-right">{Number(item.quantity)}</td>
                            <td className="py-1.5 text-right">
                                {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(item.unit_price))}
                            </td>
                            <td className="py-1.5 text-right">
                                {item.estimated_hours ? `${Number(item.estimated_hours)}h` : '-'}
                            </td>
                            <td className="py-1.5 text-right font-medium">
                                {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(item.quantity) * Number(item.unit_price))}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <div className="mt-3 flex justify-end">
                <div className="space-y-1 text-sm">
                    <div className="flex justify-between gap-8">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span>{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(snap.subtotal)}</span>
                    </div>
                    {snap.discount_amount > 0 && (
                        <div className="flex justify-between gap-8 text-red-600">
                            <span>Discount</span>
                            <span>-{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(snap.discount_amount)}</span>
                        </div>
                    )}
                    {snap.tax_amount > 0 && (
                        <div className="flex justify-between gap-8">
                            <span className="text-muted-foreground">Tax ({snap.tax_rate}%)</span>
                            <span>{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(snap.tax_amount)}</span>
                        </div>
                    )}
                    <div className="flex justify-between gap-8 border-t pt-1 font-semibold">
                        <span>Total</span>
                        <span>{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(snap.total)}</span>
                    </div>
                    {snap.total_estimated_hours > 0 && (
                        <div className="flex justify-between gap-8 text-xs text-muted-foreground">
                            <span>Est. Hours</span>
                            <span>{snap.total_estimated_hours}h</span>
                        </div>
                    )}
                    {snap.total_estimated_cost > 0 && (
                        <div className="flex justify-between gap-8 text-xs text-muted-foreground">
                            <span>Est. Cost</span>
                            <span>{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(snap.total_estimated_cost)}</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

ProposalForm.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
