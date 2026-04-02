import { router, useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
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
import { index, store, update } from '@/routes/backoffice/expense';
import type { Expense } from '@/types/expense';

type ClientOption = { id: number; name: string };
type ProjectOption = { id: number; name: string; code: string; client_id: number };

type Props = {
    expense?: Expense;
    clients?: ClientOption[];
    projects?: ProjectOption[];
};

export default function ExpenseForm({ expense, clients = [], projects = [] }: Props) {
    const { data, setData, post, put, errors, processing } = useForm(
        expense
            ? {
                  project_id: expense.project_id ?? '',
                  client_id: expense.client_id ?? '',
                  category: expense.category,
                  title: expense.title,
                  description: expense.description ?? '',
                  amount: expense.amount,
                  date: expense.date,
                  is_billable: expense.is_billable,
                  vendor_name: expense.vendor_name ?? '',
                  payment_method: expense.payment_method ?? '',
                  payment_reference: expense.payment_reference ?? '',
                  notes: expense.notes ?? '',
              }
            : {
                  project_id: '' as any,
                  client_id: '' as any,
                  category: 'other',
                  title: '',
                  description: '',
                  amount: '' as any,
                  date: new Date().toISOString().split('T')[0],
                  is_billable: false,
                  vendor_name: '',
                  payment_method: '',
                  payment_reference: '',
                  notes: '',
              },
    );

    const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (expense) {
            put(update(expense.id).url, FormResponse);
        } else {
            post(store().url, FormResponse);
        }
    };

    return (
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm">
            <h1 className="text-xl font-semibold">
                {expense ? 'Edit Expense' : 'New Expense'}
            </h1>
            <form onSubmit={onSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                        <Label>Title</Label>
                        <Input
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            placeholder="e.g. Stock photos for homepage"
                        />
                        <InputError message={errors?.title} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Category</Label>
                        <Select value={data.category} onValueChange={(v) => setData('category', v)}>
                            <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="vendor">Vendor / Subcontractor</SelectItem>
                                <SelectItem value="software">Software / Tools</SelectItem>
                                <SelectItem value="hosting">Hosting / Domain</SelectItem>
                                <SelectItem value="stock_asset">Stock Assets</SelectItem>
                                <SelectItem value="marketing">Marketing</SelectItem>
                                <SelectItem value="operational">Operational</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.category} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Amount</Label>
                        <Input
                            type="number"
                            step="1"
                            min="0"
                            value={data.amount}
                            onChange={(e) => setData('amount', e.target.value as any)}
                        />
                        <InputError message={errors?.amount} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                        <Label>Date</Label>
                        <Input
                            type="date"
                            value={data.date}
                            onChange={(e) => setData('date', e.target.value)}
                        />
                        <InputError message={errors?.date} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Project (optional)</Label>
                        <Select value={data.project_id ? String(data.project_id) : ''} onValueChange={(v) => setData('project_id', v as any)}>
                            <SelectTrigger><SelectValue placeholder="Link to project" /></SelectTrigger>
                            <SelectContent>
                                {projects.map((p) => (
                                    <SelectItem key={p.id} value={String(p.id)}>{p.code} — {p.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.project_id} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Client (optional)</Label>
                        <Select value={data.client_id ? String(data.client_id) : ''} onValueChange={(v) => setData('client_id', v as any)}>
                            <SelectTrigger><SelectValue placeholder="Link to client" /></SelectTrigger>
                            <SelectContent>
                                {clients.map((c) => (
                                    <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.client_id} />
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Description</Label>
                    <Textarea
                        rows={2}
                        value={data.description}
                        onChange={(e) => setData('description', e.target.value)}
                        placeholder="What was this expense for..."
                    />
                    <InputError message={errors?.description} />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                        <Label>Vendor Name</Label>
                        <Input
                            value={data.vendor_name}
                            onChange={(e) => setData('vendor_name', e.target.value)}
                            placeholder="Who was paid"
                        />
                        <InputError message={errors?.vendor_name} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Payment Method</Label>
                        <Select value={data.payment_method || ''} onValueChange={(v) => setData('payment_method', v)}>
                            <SelectTrigger><SelectValue placeholder="Select method" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                                <SelectItem value="cash">Cash</SelectItem>
                                <SelectItem value="credit_card">Credit Card</SelectItem>
                                <SelectItem value="e_wallet">E-Wallet</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.payment_method} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Payment Reference</Label>
                        <Input
                            value={data.payment_reference}
                            onChange={(e) => setData('payment_reference', e.target.value)}
                            placeholder="Transfer ref / receipt no."
                        />
                        <InputError message={errors?.payment_reference} />
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        id="is_billable"
                        checked={data.is_billable}
                        onChange={(e) => setData('is_billable', e.target.checked)}
                        className="size-4 rounded border-gray-300"
                    />
                    <Label htmlFor="is_billable" className="cursor-pointer">
                        Billable to client (can be added to invoice)
                    </Label>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Notes</Label>
                    <Textarea
                        rows={2}
                        value={data.notes}
                        onChange={(e) => setData('notes', e.target.value)}
                        placeholder="Internal notes..."
                    />
                    <InputError message={errors?.notes} />
                </div>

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
    );
}

ExpenseForm.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
