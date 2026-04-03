import { router, useForm } from '@inertiajs/react';
import { Copy, LoaderCircle, Plus, Send, Trash, CircleCheck } from 'lucide-react';
import { useMemo } from 'react';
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
import { index, store, update, markAsSent, markAsPaid } from '@/routes/backoffice/invoice';
import type { Invoice } from '@/types/invoice';

type ClientOption = { id: number; name: string };
type ProjectOption = { id: number; name: string; code: string; client_id: number };

type ItemForm = {
    service_id: number | string | null;
    title: string;
    description: string;
    quantity: number | string;
    unit: string;
    unit_price: number | string;
    sort_order: number;
};

type Props = {
    invoice?: Invoice;
    clients?: ClientOption[];
    projects?: ProjectOption[];
    prefill?: Record<string, any>;
    bankDefaults?: Record<string, string>;
};

const emptyItem = (): ItemForm => ({
    service_id: null,
    title: '',
    description: '',
    quantity: 1,
    unit: 'project',
    unit_price: 0,
    sort_order: 0,
});

const formatCurrency = (value: number) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(value);

export default function InvoiceForm({ invoice, clients = [], projects = [], prefill, bankDefaults }: Props) {
    const initialItems: ItemForm[] =
        invoice?.items && invoice.items.length > 0
            ? invoice.items.map((item) => ({
                  service_id: item.service_id,
                  title: item.title,
                  description: item.description ?? '',
                  quantity: item.quantity,
                  unit: item.unit,
                  unit_price: item.unit_price,
                  sort_order: item.sort_order,
              }))
            : prefill?.items
              ? prefill.items
              : [emptyItem()];

    const { data, setData, post, put, errors, processing } = useForm<{
        code: string;
        client_id: number | string;
        project_id: number | string;
        proposal_id: number | string;
        title: string;
        summary: string;
        issue_date: string;
        due_date: string;
        discount_type: string;
        discount_value: number | string;
        tax_rate: number | string;
        bank_name: string;
        bank_account_name: string;
        bank_account_number: string;
        notes: string;
        items: ItemForm[];
    }>(
        invoice
            ? {
                  code: invoice.code,
                  client_id: invoice.client_id,
                  project_id: invoice.project_id ?? '',
                  proposal_id: invoice.proposal_id ?? '',
                  title: invoice.title,
                  summary: invoice.summary ?? '',
                  issue_date: invoice.issue_date ?? '',
                  due_date: invoice.due_date ?? '',
                  discount_type: invoice.discount_type,
                  discount_value: invoice.discount_value,
                  tax_rate: invoice.tax_rate,
                  bank_name: invoice.bank_name ?? '',
                  bank_account_name: invoice.bank_account_name ?? '',
                  bank_account_number: invoice.bank_account_number ?? '',
                  notes: invoice.notes ?? '',
                  items: initialItems,
              }
            : {
                  code: '',
                  client_id: prefill?.client_id ?? '',
                  project_id: prefill?.project_id ?? '',
                  proposal_id: prefill?.proposal_id ?? '',
                  title: prefill?.title ?? '',
                  summary: '',
                  issue_date: new Date().toISOString().split('T')[0],
                  due_date: '',
                  discount_type: prefill?.discount_type ?? 'none',
                  discount_value: prefill?.discount_value ?? 0,
                  tax_rate: prefill?.tax_rate ?? 11,
                  bank_name: bankDefaults?.bank_name ?? '',
                  bank_account_name: bankDefaults?.bank_account_name ?? '',
                  bank_account_number: bankDefaults?.bank_account_number ?? '',
                  notes: '',
                  items: initialItems,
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
        return { subtotal, discountAmount, taxAmount, total };
    }, [data.items, data.discount_type, data.discount_value, data.tax_rate]);

    const updateItem = (idx: number, field: keyof ItemForm, value: any) => {
        const items = [...data.items];
        items[idx] = { ...items[idx], [field]: value };
        setData('items', items);
    };

    const addItem = () => setData('items', [...data.items, emptyItem()]);

    const removeItem = (idx: number) => {
        if (data.items.length <= 1) return;
        setData('items', data.items.filter((_, i) => i !== idx));
    };

    const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (invoice) {
            put(update(invoice.id).url, FormResponse);
        } else {
            post(store().url, FormResponse);
        }
    };

    const statusColors: Record<string, string> = {
        draft: 'bg-gray-50 text-gray-600 ring-gray-500/10',
        sent: 'bg-blue-50 text-blue-700 ring-blue-700/10',
        viewed: 'bg-purple-50 text-purple-700 ring-purple-700/10',
        paid: 'bg-green-50 text-green-700 ring-green-600/20',
        cancelled: 'bg-gray-50 text-gray-400 ring-gray-400/10',
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between">
                    <h1 className="text-xl font-semibold">
                        {invoice ? 'Edit Invoice' : 'New Invoice'}
                    </h1>
                    {invoice && (
                        <div className="flex items-center gap-2">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${statusColors[invoice.status] ?? ''}`}>
                                {invoice.is_overdue ? 'overdue' : invoice.status.replace('_', ' ')}
                            </span>
                            {invoice.status === 'draft' && (
                                <Button type="button" variant="outline" size="sm" onClick={() => router.post(markAsSent(invoice.id).url, {}, FormResponse)}>
                                    <Send className="size-3.5" /> Send
                                </Button>
                            )}
                            {['sent', 'viewed'].includes(invoice.status) && (
                                <Button type="button" variant="outline" size="sm" onClick={() => router.post(markAsPaid(invoice.id).url, { paid_amount: invoice.total, payment_method: 'bank_transfer' }, FormResponse)}>
                                    <CircleCheck className="size-3.5" /> Mark Paid
                                </Button>
                            )}
                            {invoice.status !== 'draft' && (
                                <Button type="button" variant="outline" size="sm" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/i/${invoice.token}`); toast.success('URL copied'); }}>
                                    <Copy className="size-3.5" /> URL
                                </Button>
                            )}
                        </div>
                    )}
                </div>

                <form onSubmit={onSubmit} className="space-y-6">
                    {/* Header */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="flex flex-col gap-1.5">
                            <Label>Invoice Code</Label>
                            <Input value={data.code} onChange={(e) => setData('code', e.target.value)} placeholder="INV/2026/03/001" />
                            <InputError message={errors?.code} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Client</Label>
                            <Select value={String(data.client_id)} onValueChange={(v) => setData('client_id', v as any)}>
                                <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                                <SelectContent>
                                    {clients.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <InputError message={errors?.client_id} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Project (optional)</Label>
                            <Select value={data.project_id ? String(data.project_id) : ''} onValueChange={(v) => setData('project_id', v as any)}>
                                <SelectTrigger><SelectValue placeholder="Link to project" /></SelectTrigger>
                                <SelectContent>
                                    {projects.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.code} — {p.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <InputError message={errors?.project_id} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="flex flex-col gap-1.5">
                            <Label>Title</Label>
                            <Input value={data.title} onChange={(e) => setData('title', e.target.value)} placeholder="Invoice title" />
                            <InputError message={errors?.title} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Issue Date</Label>
                            <Input type="date" value={data.issue_date} onChange={(e) => setData('issue_date', e.target.value)} />
                            <InputError message={errors?.issue_date} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Due Date</Label>
                            <Input type="date" value={data.due_date} onChange={(e) => setData('due_date', e.target.value)} />
                            <InputError message={errors?.due_date} />
                        </div>
                    </div>

                    {/* Line Items */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <Label className="text-base font-semibold">Line Items</Label>
                            <Button type="button" variant="outline" size="sm" onClick={addItem}>
                                <Plus className="size-3.5" /> Add Item
                            </Button>
                        </div>
                        <InputError message={errors?.items} />

                        <div className="rounded-lg border">
                            <div className="hidden grid-cols-[1fr_2fr_80px_100px_140px_140px_40px] gap-2 border-b bg-muted/50 p-3 text-xs font-medium text-muted-foreground sm:grid">
                                <span>Title</span><span>Description</span><span>Qty</span><span>Unit</span><span className="text-right">Rate</span><span className="text-right">Amount</span><span></span>
                            </div>
                            {data.items.map((item, idx) => {
                                const lineTotal = Number(item.quantity || 0) * Number(item.unit_price || 0);
                                return (
                                    <div key={idx} className="grid grid-cols-1 gap-2 border-b p-3 last:border-b-0 sm:grid-cols-[1fr_2fr_80px_100px_140px_140px_40px] sm:items-start">
                                        <div>
                                            <Input value={item.title} onChange={(e) => updateItem(idx, 'title', e.target.value)} placeholder="Item" className="text-sm" />
                                            <InputError message={(errors as any)?.[`items.${idx}.title`]} />
                                        </div>
                                        <Input value={item.description} onChange={(e) => updateItem(idx, 'description', e.target.value)} placeholder="Description" className="text-sm" />
                                        <Input type="number" step="0.01" min="0.01" value={item.quantity} onChange={(e) => updateItem(idx, 'quantity', e.target.value)} className="text-sm" />
                                        <Select value={item.unit} onValueChange={(v) => updateItem(idx, 'unit', v)}>
                                            <SelectTrigger className="text-sm"><SelectValue /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="project">Project</SelectItem>
                                                <SelectItem value="hour">Hour</SelectItem>
                                                <SelectItem value="month">Month</SelectItem>
                                                <SelectItem value="page">Page</SelectItem>
                                                <SelectItem value="post">Post</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <CurrencyInput value={item.unit_price} onValueChange={(v) => updateItem(idx, 'unit_price', v)} className="text-sm" />
                                        <div className="flex items-center justify-end text-sm font-medium">{formatCurrency(lineTotal)}</div>
                                        <div className="flex items-center">
                                            <Button type="button" variant="ghost" size="icon" className="size-8 text-red-500 hover:text-red-600" onClick={() => removeItem(idx)} disabled={data.items.length <= 1}>
                                                <Trash className="size-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Totals */}
                    <div className="flex justify-end">
                        <div className="w-full max-w-sm space-y-2 rounded-lg border bg-muted/30 p-4">
                            <div className="flex justify-between text-sm">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span className="font-medium">{formatCurrency(calculations.subtotal)}</span>
                            </div>
                            <div className="flex items-end gap-2">
                                <div className="flex-1">
                                    <Label className="text-xs">Discount</Label>
                                    <Select value={data.discount_type} onValueChange={(v) => setData('discount_type', v)}>
                                        <SelectTrigger className="text-sm"><SelectValue /></SelectTrigger>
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
                                            <CurrencyInput value={data.discount_value} onValueChange={(v) => setData('discount_value', v)} className="text-sm" />
                                        ) : (
                                            <Input type="number" min="0" max="100" step="0.01" value={data.discount_value} onChange={(e) => setData('discount_value', e.target.value as any)} className="text-right text-sm" />
                                        )}
                                    </div>
                                )}
                            </div>
                            {calculations.discountAmount > 0 && (
                                <div className="flex justify-between text-sm text-red-600">
                                    <span>Discount{data.discount_type === 'percentage' && ` (${data.discount_value}%)`}</span>
                                    <span>-{formatCurrency(calculations.discountAmount)}</span>
                                </div>
                            )}
                            <div className="flex items-end gap-2">
                                <div className="flex-1"><Label className="text-xs">Tax (PPN)</Label></div>
                                <div className="w-28 flex items-center gap-1">
                                    <Input type="number" min="0" max="100" step="0.1" value={data.tax_rate} onChange={(e) => setData('tax_rate', e.target.value as any)} className="text-right text-sm" />
                                    <span className="text-sm text-muted-foreground">%</span>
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

                    {/* Bank Details */}
                    <div className="space-y-3">
                        <Label className="text-base font-semibold">Payment Details</Label>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div className="flex flex-col gap-1.5">
                                <Label>Bank Name</Label>
                                <Input value={data.bank_name} onChange={(e) => setData('bank_name', e.target.value)} placeholder="e.g. BCA" />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label>Account Name</Label>
                                <Input value={data.bank_account_name} onChange={(e) => setData('bank_account_name', e.target.value)} placeholder="PT Agency Name" />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label>Account Number</Label>
                                <Input value={data.bank_account_number} onChange={(e) => setData('bank_account_number', e.target.value)} placeholder="123-456-7890" />
                            </div>
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="flex flex-col gap-1.5">
                        <Label>Notes</Label>
                        <Textarea rows={3} value={data.notes} onChange={(e) => setData('notes', e.target.value)} placeholder="Additional notes..." />
                        <InputError message={errors?.notes} />
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <Button type="button" variant="outline" onClick={() => router.visit(index().url)}>Cancel</Button>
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

InvoiceForm.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
