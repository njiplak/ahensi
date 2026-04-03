import { router } from '@inertiajs/react';
import { Clock, DollarSign, FileText, LoaderCircle, Pencil, Plus, Receipt, RefreshCw, Trash } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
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
import { jsonHeaders } from '@/lib/csrf';
import type { Project } from '@/types/project';

type BillingSummary = {
    unbilled_time_entries: number;
    unbilled_milestones: number;
    unbilled_expenses: number;
};

type PreviewItem = {
    title: string;
    description: string | null;
    quantity: number;
    unit: string;
    unit_price: number;
};

type PreviewData = {
    preview: {
        payloads: Record<string, unknown>;
        items: PreviewItem[];
        time_entry_ids?: number[];
        milestone_ids?: number[];
        warnings?: string[];
        summary?: {
            hours_bank: number;
            hours_used: number;
            hours_overage: number;
        };
    };
    unbilled_expenses: Array<{
        id: number;
        title: string;
        amount: number;
        date: string;
        vendor_name: string | null;
    }>;
};

type Props = {
    project: Project;
    billingSummary: BillingSummary;
};

function formatCurrency(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

export default function BillingTab({ project, billingSummary }: Props) {
    // Time entry form state
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [groupBy, setGroupBy] = useState('user');

    // Retainer form state
    const [billingMonth, setBillingMonth] = useState(
        new Date().toISOString().slice(0, 7) + '-01',
    );

    // Milestone selection
    const [selectedMilestones, setSelectedMilestones] = useState<number[]>([]);

    // Preview dialog
    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewData, setPreviewData] = useState<PreviewData | null>(null);
    const [previewType, setPreviewType] = useState<string>('');
    const [selectedExpenses, setSelectedExpenses] = useState<number[]>([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Invoice header fields for generation
    const [invoiceCode, setInvoiceCode] = useState('');
    const [invoiceTitle, setInvoiceTitle] = useState('');

    const fetchPreview = async (type: string) => {
        setLoading(true);
        setPreviewType(type);

        const params = new URLSearchParams({ project_id: String(project.id), type });

        if (type === 'time_entries') {
            params.set('date_from', dateFrom);
            params.set('date_to', dateTo);
            params.set('group_by', groupBy);
        } else if (type === 'milestones') {
            selectedMilestones.forEach((id) => params.append('milestone_ids[]', String(id)));
        } else if (type === 'retainer') {
            params.set('billing_month', billingMonth);
        }

        try {
            const response = await fetch(
                `/backoffice/invoice/generate/preview?${params.toString()}`,
                { headers: { Accept: 'application/json' } },
            );

            if (!response.ok) {
                const body = await response.json().catch(() => ({}));
                toast.error(body.message ?? 'Failed to generate preview.');
                return;
            }

            const data: PreviewData = await response.json();
            setPreviewData(data);
            setSelectedExpenses([]);

            // Set default invoice title from preview payloads
            const payloads = data.preview.payloads;
            setInvoiceTitle((payloads.title as string) ?? '');
            setInvoiceCode('');

            setPreviewOpen(true);
        } finally {
            setLoading(false);
        }
    };

    const submitGenerate = async () => {
        if (!previewData || !invoiceCode) {
            toast.error('Invoice code is required.');
            return;
        }

        setSubmitting(true);

        const body: Record<string, unknown> = {
            project_id: project.id,
            type: previewType,
            code: invoiceCode,
            title: invoiceTitle,
            discount_type: 'none',
            discount_value: 0,
            tax_rate: 11,
            expense_ids: selectedExpenses,
        };

        if (previewType === 'time_entries') {
            body.date_from = dateFrom;
            body.date_to = dateTo;
            body.group_by = groupBy;
            body.time_entry_ids = previewData.preview.time_entry_ids ?? [];
        } else if (previewType === 'milestones') {
            body.milestone_ids = selectedMilestones;
        } else if (previewType === 'retainer') {
            body.billing_month = billingMonth;
        }

        // Copy bank defaults from preview payloads
        const payloads = previewData.preview.payloads;
        body.bank_name = payloads.bank_name;
        body.bank_account_name = payloads.bank_account_name;
        body.bank_account_number = payloads.bank_account_number;

        try {
            const response = await fetch('/backoffice/invoice/generate', {
                method: 'POST',
                headers: jsonHeaders(),
                body: JSON.stringify(body),
            });

            if (!response.ok) {
                const errorBody = await response.json().catch(() => ({}));
                toast.error(errorBody.errors ?? errorBody.message ?? 'Failed to generate invoice.');
                return;
            }

            toast.success('Invoice generated successfully.');
            setPreviewOpen(false);
            // Redirect to invoice list
            router.visit('/backoffice/invoice');
        } finally {
            setSubmitting(false);
        }
    };

    const toggleMilestone = (id: number) => {
        setSelectedMilestones((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
        );
    };

    const toggleExpense = (id: number) => {
        setSelectedExpenses((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
        );
    };

    const previewItems = previewData?.preview.items ?? [];
    const previewSubtotal = previewItems.reduce(
        (sum, item) => sum + item.quantity * item.unit_price,
        0,
    );
    const expenseTotal = (previewData?.unbilled_expenses ?? [])
        .filter((e) => selectedExpenses.includes(e.id))
        .reduce((sum, e) => sum + e.amount, 0);
    const grandTotal = previewSubtotal + expenseTotal;

    const billableMilestones = (project.milestones ?? []).filter(
        (m) => m.amount != null && m.amount > 0 && !m.invoice_id,
    );

    return (
        <>
            {/* Preview / Confirm Dialog */}
            <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
                <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Generate Invoice — Preview</DialogTitle>
                    </DialogHeader>

                    {previewData && (
                        <div className="space-y-4">
                            {/* Warnings */}
                            {(previewData.preview.warnings ?? []).length > 0 && (
                                <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3">
                                    {previewData.preview.warnings!.map((w, i) => (
                                        <p key={i} className="text-sm text-yellow-800">
                                            {w}
                                        </p>
                                    ))}
                                </div>
                            )}

                            {/* Invoice header fields */}
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="flex flex-col gap-1.5">
                                    <Label>Invoice Code *</Label>
                                    <Input
                                        value={invoiceCode}
                                        onChange={(e) => setInvoiceCode(e.target.value)}
                                        placeholder="INV-0001"
                                    />
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <Label>Title</Label>
                                    <Input
                                        value={invoiceTitle}
                                        onChange={(e) => setInvoiceTitle(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Line items */}
                            <div>
                                <h4 className="mb-2 text-sm font-semibold text-muted-foreground">
                                    Line Items
                                </h4>
                                <div className="overflow-x-auto rounded-lg border">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="border-b bg-muted/50">
                                                <th className="px-3 py-2 text-left font-medium">
                                                    Item
                                                </th>
                                                <th className="px-3 py-2 text-right font-medium">
                                                    Qty
                                                </th>
                                                <th className="px-3 py-2 text-left font-medium">
                                                    Unit
                                                </th>
                                                <th className="px-3 py-2 text-right font-medium">
                                                    Rate
                                                </th>
                                                <th className="px-3 py-2 text-right font-medium">
                                                    Amount
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {previewItems.map((item, i) => (
                                                <tr key={i} className="border-b last:border-0">
                                                    <td className="px-3 py-2">
                                                        <div className="font-medium">
                                                            {item.title}
                                                        </div>
                                                        {item.description && (
                                                            <div className="text-xs text-muted-foreground">
                                                                {item.description}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-2 text-right">
                                                        {item.quantity}
                                                    </td>
                                                    <td className="px-3 py-2">{item.unit}</td>
                                                    <td className="px-3 py-2 text-right">
                                                        {formatCurrency(item.unit_price)}
                                                    </td>
                                                    <td className="px-3 py-2 text-right font-medium">
                                                        {formatCurrency(
                                                            item.quantity * item.unit_price,
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                            {previewItems.length === 0 && (
                                                <tr>
                                                    <td
                                                        colSpan={5}
                                                        className="px-3 py-4 text-center text-muted-foreground"
                                                    >
                                                        No billable items found.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* Unbilled expenses */}
                            {(previewData.unbilled_expenses ?? []).length > 0 && (
                                <div>
                                    <h4 className="mb-2 text-sm font-semibold text-muted-foreground">
                                        Include Billable Expenses
                                    </h4>
                                    <div className="space-y-1.5">
                                        {previewData.unbilled_expenses.map((expense) => (
                                            <label
                                                key={expense.id}
                                                className="flex cursor-pointer items-center gap-2 rounded-md border p-2 text-sm hover:bg-accent/50"
                                            >
                                                <Checkbox
                                                    checked={selectedExpenses.includes(expense.id)}
                                                    onCheckedChange={() =>
                                                        toggleExpense(expense.id)
                                                    }
                                                />
                                                <span className="flex-1">{expense.title}</span>
                                                <span className="text-muted-foreground">
                                                    {expense.date}
                                                </span>
                                                <span className="font-medium">
                                                    {formatCurrency(expense.amount)}
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Totals */}
                            <div className="flex justify-end">
                                <div className="w-64 space-y-1 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Subtotal</span>
                                        <span>{formatCurrency(previewSubtotal)}</span>
                                    </div>
                                    {expenseTotal > 0 && (
                                        <div className="flex justify-between">
                                            <span className="text-muted-foreground">
                                                Expenses
                                            </span>
                                            <span>{formatCurrency(expenseTotal)}</span>
                                        </div>
                                    )}
                                    <div className="flex justify-between border-t pt-1 font-semibold">
                                        <span>Total (before tax)</span>
                                        <span>{formatCurrency(grandTotal)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setPreviewOpen(false)}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            disabled={submitting || previewItems.length === 0 || !invoiceCode}
                            onClick={submitGenerate}
                        >
                            {submitting && <LoaderCircle className="size-4 animate-spin" />}
                            Generate Invoice
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Main billing tab content */}
            <div className="space-y-6">
                {/* Summary cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="size-4" />
                            Unbilled Time Entries
                        </div>
                        <div className="mt-1 text-2xl font-semibold">
                            {billingSummary.unbilled_time_entries}
                        </div>
                    </div>
                    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <FileText className="size-4" />
                            Unbilled Milestones
                        </div>
                        <div className="mt-1 text-2xl font-semibold">
                            {billingSummary.unbilled_milestones}
                        </div>
                    </div>
                    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Receipt className="size-4" />
                            Unbilled Expenses
                        </div>
                        <div className="mt-1 text-2xl font-semibold">
                            {billingSummary.unbilled_expenses}
                        </div>
                    </div>
                </div>

                {/* Hourly billing section */}
                {project.type === 'hourly' && (
                    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                            <DollarSign className="size-4" />
                            Generate Invoice from Time Entries
                        </h3>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                            <div className="flex flex-col gap-1.5">
                                <Label>Date From</Label>
                                <Input
                                    type="date"
                                    value={dateFrom}
                                    onChange={(e) => setDateFrom(e.target.value)}
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label>Date To</Label>
                                <Input
                                    type="date"
                                    value={dateTo}
                                    onChange={(e) => setDateTo(e.target.value)}
                                />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label>Group By</Label>
                                <Select value={groupBy} onValueChange={setGroupBy}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="user">Team Member</SelectItem>
                                        <SelectItem value="task">Task</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex items-end">
                                <Button
                                    onClick={() => fetchPreview('time_entries')}
                                    disabled={loading || !dateFrom || !dateTo}
                                    className="w-full"
                                >
                                    {loading && previewType === 'time_entries' && (
                                        <LoaderCircle className="size-4 animate-spin" />
                                    )}
                                    Preview Invoice
                                </Button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Fixed price / milestone billing section */}
                {project.type === 'fixed_price' && billableMilestones.length > 0 && (
                    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                            <FileText className="size-4" />
                            Generate Invoice from Milestones
                        </h3>
                        <div className="space-y-2">
                            {billableMilestones.map((m) => (
                                <label
                                    key={m.id}
                                    className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 hover:bg-accent/50"
                                >
                                    <Checkbox
                                        checked={selectedMilestones.includes(m.id)}
                                        onCheckedChange={() => toggleMilestone(m.id)}
                                    />
                                    <div className="flex-1">
                                        <span className="text-sm font-medium">{m.name}</span>
                                        <Badge variant="secondary" className="ml-2">
                                            {m.status.replace('_', ' ')}
                                        </Badge>
                                    </div>
                                    <span className="text-sm font-semibold">
                                        {formatCurrency(m.amount!)}
                                    </span>
                                </label>
                            ))}
                        </div>
                        <Button
                            className="mt-4"
                            onClick={() => fetchPreview('milestones')}
                            disabled={loading || selectedMilestones.length === 0}
                        >
                            {loading && previewType === 'milestones' && (
                                <LoaderCircle className="size-4 animate-spin" />
                            )}
                            Preview Invoice ({selectedMilestones.length} selected)
                        </Button>
                    </div>
                )}

                {/* Retainer billing section */}
                {project.type === 'retainer' && (
                    <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                            <DollarSign className="size-4" />
                            Generate Retainer Invoice
                        </h3>
                        {project.retainer_monthly_amount ? (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div className="flex flex-col gap-1.5">
                                    <Label>Billing Month</Label>
                                    <Input
                                        type="month"
                                        value={billingMonth.slice(0, 7)}
                                        onChange={(e) =>
                                            setBillingMonth(e.target.value + '-01')
                                        }
                                    />
                                </div>
                                <div className="flex flex-col justify-end gap-1 text-sm">
                                    <span className="text-muted-foreground">Monthly Amount</span>
                                    <span className="font-semibold">
                                        {formatCurrency(project.retainer_monthly_amount)}
                                    </span>
                                </div>
                                <div className="flex items-end">
                                    <Button
                                        onClick={() => fetchPreview('retainer')}
                                        disabled={loading}
                                        className="w-full"
                                    >
                                        {loading && previewType === 'retainer' && (
                                            <LoaderCircle className="size-4 animate-spin" />
                                        )}
                                        Preview Invoice
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                No monthly retainer amount configured. Edit the project to set it up.
                            </p>
                        )}
                    </div>
                )}

                {/* Empty state */}
                {project.type === 'fixed_price' && billableMilestones.length === 0 && (
                    <div className="rounded-xl border border-dashed border-border p-8 text-center">
                        <p className="text-sm text-muted-foreground">
                            No billable milestones. Add amounts to milestones in the Milestones tab to enable milestone billing.
                        </p>
                    </div>
                )}

                {/* Recurring invoices section */}
                <RecurringInvoicesSection project={project} />
            </div>
        </>
    );
}

type RecurringSchedule = {
    id: number;
    frequency: string;
    title: string;
    description: string | null;
    amount: number;
    tax_rate: number;
    next_run_at: string;
    last_generated_at: string | null;
    generated_count: number;
    is_active: boolean;
};

const frequencyLabels: Record<string, string> = {
    weekly: 'Weekly',
    monthly: 'Monthly',
    quarterly: 'Quarterly',
    yearly: 'Yearly',
};

function RecurringInvoicesSection({ project }: { project: Project }) {
    const [schedules, setSchedules] = useState<RecurringSchedule[]>([]);
    const [adding, setAdding] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState({
        frequency: 'monthly',
        title: '',
        description: '',
        amount: '',
        tax_rate: '11',
        next_run_at: '',
        is_active: true,
    });
    const baseUrl = `/backoffice/project/${project.id}/recurring-invoice`;

    const reload = useCallback(async () => {
        const res = await fetch(`${baseUrl}/fetch`);
        if (res.ok) {
            const json = await res.json();
            setSchedules(json.items ?? []);
        }
    }, [baseUrl]);

    useEffect(() => {
        reload();
    }, [reload]);

    const resetForm = () => {
        setForm({ frequency: 'monthly', title: '', description: '', amount: '', tax_rate: '11', next_run_at: '', is_active: true });
        setAdding(false);
        setEditingId(null);
    };

    const handleStore = async () => {
        if (!form.title.trim() || !form.amount || !form.next_run_at) return;
        const res = await fetch(baseUrl, {
            method: 'POST',
            headers: jsonHeaders(),
            body: JSON.stringify({ ...form, amount: Number(form.amount), tax_rate: Number(form.tax_rate), description: form.description || null }),
        });
        if (res.ok) {
            toast.success('Recurring schedule created.');
            resetForm();
            reload();
        } else {
            const body = await res.json().catch(() => ({}));
            toast.error(body.message ?? 'Failed to create schedule.');
        }
    };

    const handleUpdate = async (id: number) => {
        const res = await fetch(`${baseUrl}/${id}`, {
            method: 'PUT',
            headers: jsonHeaders(),
            body: JSON.stringify({ ...form, amount: Number(form.amount), tax_rate: Number(form.tax_rate), description: form.description || null }),
        });
        if (res.ok) {
            toast.success('Schedule updated.');
            resetForm();
            reload();
        } else {
            const body = await res.json().catch(() => ({}));
            toast.error(body.message ?? 'Failed to update schedule.');
        }
    };

    const handleDelete = async (id: number) => {
        const res = await fetch(`${baseUrl}/${id}`, { method: 'DELETE', headers: jsonHeaders() });
        if (res.ok) {
            toast.success('Schedule deleted.');
            reload();
        } else {
            toast.error('Failed to delete schedule.');
        }
    };

    const startEdit = (s: RecurringSchedule) => {
        setEditingId(s.id);
        setForm({
            frequency: s.frequency,
            title: s.title,
            description: s.description ?? '',
            amount: String(s.amount),
            tax_rate: String(s.tax_rate),
            next_run_at: s.next_run_at,
            is_active: s.is_active,
        });
        setAdding(false);
    };

    const formatDate = (d: string | null) => {
        if (!d) return '-';
        return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    return (
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                    <RefreshCw className="size-4" />
                    Recurring Invoices
                </h3>
                <Button size="sm" variant="outline" onClick={() => { resetForm(); setAdding(true); }}>
                    <Plus className="size-3.5" />
                    Add Schedule
                </Button>
            </div>

            {(adding || editingId !== null) && (
                <div className="mb-4 rounded-lg border bg-muted/30 p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label>Title</Label>
                            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Monthly Retainer" />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Frequency</Label>
                            <Select value={form.frequency} onValueChange={(v) => setForm({ ...form, frequency: v })}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="weekly">Weekly</SelectItem>
                                    <SelectItem value="monthly">Monthly</SelectItem>
                                    <SelectItem value="quarterly">Quarterly</SelectItem>
                                    <SelectItem value="yearly">Yearly</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Amount (IDR)</Label>
                            <CurrencyInput value={form.amount} onValueChange={(v) => setForm({ ...form, amount: String(v) })} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Tax Rate (%)</Label>
                            <Input type="number" min="0" max="100" step="0.01" value={form.tax_rate} onChange={(e) => setForm({ ...form, tax_rate: e.target.value })} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Next Run Date</Label>
                            <Input type="date" value={form.next_run_at} onChange={(e) => setForm({ ...form, next_run_at: e.target.value })} />
                        </div>
                        {editingId && (
                            <div className="flex flex-col gap-1.5">
                                <Label>Status</Label>
                                <Select value={form.is_active ? 'active' : 'paused'} onValueChange={(v) => setForm({ ...form, is_active: v === 'active' })}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="active">Active</SelectItem>
                                        <SelectItem value="paused">Paused</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                        <Button size="sm" onClick={() => editingId ? handleUpdate(editingId) : handleStore()} disabled={!form.title.trim() || !form.amount || !form.next_run_at}>
                            {editingId ? 'Update' : 'Create'}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={resetForm}>Cancel</Button>
                    </div>
                </div>
            )}

            {schedules.length === 0 && !adding ? (
                <p className="text-sm text-muted-foreground">No recurring invoice schedules. Set one up for automated billing.</p>
            ) : (
                <div className="space-y-2">
                    {schedules.map((s) => (
                        <div key={s.id} className="group flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-accent/50">
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium">{s.title}</span>
                                    <span className="inline-flex items-center rounded-full bg-blue-50 px-1.5 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
                                        {frequencyLabels[s.frequency] ?? s.frequency}
                                    </span>
                                    <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                                        s.is_active ? 'bg-green-50 text-green-700 ring-green-600/20' : 'bg-gray-50 text-gray-600 ring-gray-500/10'
                                    }`}>
                                        {s.is_active ? 'Active' : 'Paused'}
                                    </span>
                                </div>
                                <div className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
                                    <span>{formatCurrency(s.amount)}</span>
                                    <span>Next: {formatDate(s.next_run_at)}</span>
                                    {s.last_generated_at && <span>Last: {formatDate(s.last_generated_at)}</span>}
                                    {s.generated_count > 0 && <span>{s.generated_count} generated</span>}
                                </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                                <Button variant="ghost" size="icon" className="size-7" onClick={() => startEdit(s)}>
                                    <Pencil className="size-3" />
                                </Button>
                                <Button variant="ghost" size="icon" className="size-7 text-destructive hover:text-destructive" onClick={() => handleDelete(s.id)}>
                                    <Trash className="size-3" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
