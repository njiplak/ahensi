import { Ban, CheckCircle2, LoaderCircle, Pencil, Plus, Trash } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { jsonHeaders } from '@/lib/csrf';

type CreditNote = {
    id: number;
    code: string;
    reason: string;
    amount: number;
    status: string;
    issue_date: string | null;
    notes: string | null;
    created_at: string;
    invoice?: { id: number; code: string; title: string } | null;
    client?: { id: number; name: string } | null;
};

const statusColors: Record<string, string> = {
    draft: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    issued: 'bg-green-50 text-green-700 ring-green-600/20',
    voided: 'bg-red-50 text-red-700 ring-red-600/10',
};

function formatCurrency(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(amount);
}

function formatDate(date: string | null): string {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

type FormData = {
    code: string;
    invoice_id: string;
    reason: string;
    amount: string;
    issue_date: string;
    notes: string;
};

const emptyForm: FormData = { code: '', invoice_id: '', reason: '', amount: '', issue_date: '', notes: '' };

export default function CreditNoteIndex() {
    const [items, setItems] = useState<CreditNote[]>([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState<FormData>(emptyForm);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    const reload = useCallback(async () => {
        const res = await fetch('/backoffice/credit-note/fetch?per_page=50&sort=-created_at');
        if (res.ok) {
            const json = await res.json();
            setItems(json.data ?? []);
        }
        setLoading(false);
    }, []);

    useEffect(() => { reload(); }, [reload]);

    const openCreate = () => {
        setEditingId(null);
        setForm(emptyForm);
        setErrors({});
        setDialogOpen(true);
    };

    const openEdit = (cn: CreditNote) => {
        setEditingId(cn.id);
        setForm({
            code: cn.code,
            invoice_id: cn.invoice?.id?.toString() ?? '',
            reason: cn.reason,
            amount: String(cn.amount),
            issue_date: cn.issue_date ?? '',
            notes: cn.notes ?? '',
        });
        setErrors({});
        setDialogOpen(true);
    };

    const handleSubmit = async () => {
        setProcessing(true);
        setErrors({});

        const url = editingId ? `/backoffice/credit-note/${editingId}` : '/backoffice/credit-note';
        const method = editingId ? 'PUT' : 'POST';
        const payload: Record<string, unknown> = {
            reason: form.reason,
            amount: Number(form.amount),
            issue_date: form.issue_date || null,
            notes: form.notes || null,
        };
        if (!editingId) {
            payload.code = form.code;
            payload.invoice_id = Number(form.invoice_id);
        }

        const res = await fetch(url, {
            method,
            headers: jsonHeaders(),
            body: JSON.stringify(payload),
        });

        if (res.ok) {
            toast.success(editingId ? 'Credit note updated.' : 'Credit note created.');
            setDialogOpen(false);
            reload();
        } else {
            const body = await res.json().catch(() => ({}));
            if (body.errors) {
                const flat: Record<string, string> = {};
                for (const [key, msgs] of Object.entries(body.errors)) {
                    flat[key] = Array.isArray(msgs) ? msgs[0] : String(msgs);
                }
                setErrors(flat);
            } else {
                toast.error(body.message ?? 'Failed.');
            }
        }
        setProcessing(false);
    };

    const handleIssue = async (id: number) => {
        const res = await fetch(`/backoffice/credit-note/${id}/issue`, { method: 'POST', headers: jsonHeaders() });
        if (res.ok) { toast.success('Credit note issued.'); reload(); }
        else { toast.error('Failed to issue.'); }
    };

    const handleVoid = async (id: number) => {
        const res = await fetch(`/backoffice/credit-note/${id}/void`, { method: 'POST', headers: jsonHeaders() });
        if (res.ok) { toast.success('Credit note voided.'); reload(); }
        else { toast.error('Failed to void.'); }
    };

    const handleDelete = async (id: number) => {
        const res = await fetch(`/backoffice/credit-note/${id}`, { method: 'DELETE', headers: jsonHeaders() });
        if (res.ok) { toast.success('Credit note deleted.'); reload(); }
        else {
            const body = await res.json().catch(() => ({}));
            toast.error(body.message ?? 'Failed to delete.');
        }
    };

    return (
        <>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{editingId ? 'Edit Credit Note' : 'New Credit Note'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                        {!editingId && (
                            <>
                                <div className="flex flex-col gap-1.5">
                                    <Label>Code</Label>
                                    <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="CN-0001" />
                                    {errors.code && <p className="text-xs text-destructive">{errors.code}</p>}
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <Label>Invoice ID</Label>
                                    <Input type="number" value={form.invoice_id} onChange={(e) => setForm({ ...form, invoice_id: e.target.value })} placeholder="Invoice ID to credit" />
                                    {errors.invoice_id && <p className="text-xs text-destructive">{errors.invoice_id}</p>}
                                </div>
                            </>
                        )}
                        <div className="flex flex-col gap-1.5">
                            <Label>Reason</Label>
                            <Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Overcharge, dispute, etc." />
                            {errors.reason && <p className="text-xs text-destructive">{errors.reason}</p>}
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1.5">
                                <Label>Amount (IDR)</Label>
                                <CurrencyInput value={form.amount} onValueChange={(v) => setForm({ ...form, amount: String(v) })} />
                                {errors.amount && <p className="text-xs text-destructive">{errors.amount}</p>}
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label>Issue Date</Label>
                                <Input type="date" value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} />
                            </div>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Notes</Label>
                            <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="resize-none text-sm" />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleSubmit} disabled={processing || !form.reason.trim() || !form.amount}>
                            {processing && <LoaderCircle className="size-4 animate-spin" />}
                            {editingId ? 'Update' : 'Create'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-semibold">Credit Notes</h1>
                        <p className="text-sm text-muted-foreground">Issue credits for overcharges or disputed amounts</p>
                    </div>
                    <Button onClick={openCreate}>
                        <Plus className="size-4" />
                        New Credit Note
                    </Button>
                </div>

                {loading ? (
                    <div className="flex justify-center py-12">
                        <LoaderCircle className="size-5 animate-spin text-muted-foreground" />
                    </div>
                ) : items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
                        <p className="text-sm text-muted-foreground">No credit notes yet.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto rounded-xl border border-border">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/50">
                                    <th className="px-4 py-3 text-left font-medium">Code</th>
                                    <th className="px-4 py-3 text-left font-medium">Invoice</th>
                                    <th className="px-4 py-3 text-left font-medium">Client</th>
                                    <th className="px-4 py-3 text-left font-medium">Reason</th>
                                    <th className="px-4 py-3 text-right font-medium">Amount</th>
                                    <th className="px-4 py-3 text-left font-medium">Status</th>
                                    <th className="px-4 py-3 text-left font-medium">Date</th>
                                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((cn) => (
                                    <tr key={cn.id} className="border-b last:border-0 hover:bg-accent/50">
                                        <td className="px-4 py-3 font-medium">{cn.code}</td>
                                        <td className="px-4 py-3 text-muted-foreground">{cn.invoice?.code ?? '-'}</td>
                                        <td className="px-4 py-3">{cn.client?.name ?? '-'}</td>
                                        <td className="px-4 py-3">{cn.reason}</td>
                                        <td className="px-4 py-3 text-right font-medium">{formatCurrency(cn.amount)}</td>
                                        <td className="px-4 py-3">
                                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${statusColors[cn.status] ?? ''}`}>
                                                {cn.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-muted-foreground">{formatDate(cn.issue_date)}</td>
                                        <td className="px-4 py-3">
                                            <div className="flex items-center justify-end gap-1">
                                                {cn.status === 'draft' && (
                                                    <>
                                                        <Button variant="ghost" size="icon" className="size-7" onClick={() => handleIssue(cn.id)} title="Issue">
                                                            <CheckCircle2 className="size-3.5 text-green-600" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" className="size-7" onClick={() => openEdit(cn)} title="Edit">
                                                            <Pencil className="size-3.5" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" className="size-7" onClick={() => handleDelete(cn.id)} title="Delete">
                                                            <Trash className="size-3.5 text-destructive" />
                                                        </Button>
                                                    </>
                                                )}
                                                {cn.status === 'issued' && (
                                                    <Button variant="ghost" size="icon" className="size-7" onClick={() => handleVoid(cn.id)} title="Void">
                                                        <Ban className="size-3.5 text-destructive" />
                                                    </Button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </>
    );
}

CreditNoteIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
