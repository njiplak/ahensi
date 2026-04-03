import { router, useForm } from '@inertiajs/react';
import { LoaderCircle, Plus, Trash } from 'lucide-react';
import { useMemo } from 'react';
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
import { index, store, update } from '@/routes/backoffice/proposal-template';

type ServiceOption = {
    id: number;
    name: string;
    description: string | null;
    base_price: number | null;
    pricing_unit: string;
};

type TemplateItem = {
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

type ProposalTemplate = {
    id: number;
    name: string;
    category: string | null;
    terms: string | null;
    notes: string | null;
    discount_type: string;
    discount_value: number | string;
    tax_rate: number | string;
    items?: TemplateItem[];
};

type Props = {
    template?: ProposalTemplate;
    services?: ServiceOption[];
};

const emptyItem = (): TemplateItem => ({
    service_id: null,
    title: '',
    description: '',
    quantity: 1,
    unit: 'project',
    unit_price: 0,
    estimated_hours: '',
    cost_rate: '',
    sort_order: 0,
});

const formatCurrency = (value: number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(value);

export default function ProposalTemplateForm({ template, services = [] }: Props) {
    const initialItems: TemplateItem[] =
        template?.items && template.items.length > 0
            ? template.items.map((item) => ({
                  ...item,
                  description: item.description ?? '',
                  estimated_hours: item.estimated_hours ?? '',
                  cost_rate: item.cost_rate ?? '',
              }))
            : [emptyItem()];

    const { data, setData, post, put, errors, processing } = useForm({
        name: template?.name ?? '',
        category: template?.category ?? '',
        terms: template?.terms ?? '',
        notes: template?.notes ?? '',
        discount_type: template?.discount_type ?? 'none',
        discount_value: template?.discount_value ?? 0,
        tax_rate: template?.tax_rate ?? 11,
        items: initialItems,
    });

    const subtotal = useMemo(
        () => data.items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unit_price), 0),
        [data.items],
    );
    const discountAmount = useMemo(() => {
        if (data.discount_type === 'fixed') return Number(data.discount_value);
        if (data.discount_type === 'percentage') return subtotal * Number(data.discount_value) / 100;
        return 0;
    }, [subtotal, data.discount_type, data.discount_value]);
    const taxAmount = useMemo(() => (subtotal - discountAmount) * Number(data.tax_rate) / 100, [subtotal, discountAmount, data.tax_rate]);
    const total = subtotal - discountAmount + taxAmount;

    const totalEstimatedHours = useMemo(
        () => data.items.reduce((sum, item) => sum + Number(item.estimated_hours || 0), 0),
        [data.items],
    );

    const totalEstimatedCost = useMemo(
        () => data.items.reduce((sum, item) => sum + Number(item.estimated_hours || 0) * Number(item.cost_rate || 0), 0),
        [data.items],
    );

    const setItem = (index: number, key: keyof TemplateItem, value: any) => {
        const items = [...data.items];
        items[index] = { ...items[index], [key]: value };
        setData('items', items);
    };

    const addItem = () => setData('items', [...data.items, emptyItem()]);
    const removeItem = (index: number) => setData('items', data.items.filter((_, i) => i !== index));

    const addFromService = (service: ServiceOption) => {
        setData('items', [
            ...data.items,
            {
                service_id: service.id,
                title: service.name,
                description: service.description ?? '',
                quantity: 1,
                unit: service.pricing_unit,
                unit_price: service.base_price ?? 0,
                estimated_hours: '',
                cost_rate: '',
                sort_order: data.items.length,
            },
        ]);
    };

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (template) {
            put(update(template.id).url, FormResponse);
        } else {
            post(store().url, FormResponse);
        }
    };

    return (
        <div className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-sm">
            <h1 className="text-xl font-semibold">{template ? 'Edit Template' : 'New Proposal Template'}</h1>

            <form onSubmit={onSubmit} className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Template Name</Label>
                        <Input value={data.name} onChange={(e) => setData('name', e.target.value)} placeholder="e.g. Standard Website Build" />
                        <InputError message={errors?.name} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Category</Label>
                        <Input value={data.category} onChange={(e) => setData('category', e.target.value)} placeholder="e.g. Web Development" />
                        <InputError message={errors?.category} />
                    </div>
                </div>

                <div>
                    <div className="mb-2 flex items-center justify-between">
                        <Label>Line Items</Label>
                        <div className="flex gap-2">
                            {services.length > 0 && (
                                <Select onValueChange={(v) => addFromService(services.find((s) => s.id === Number(v))!)}>
                                    <SelectTrigger className="h-8 w-[180px] text-xs"><SelectValue placeholder="Add from catalog" /></SelectTrigger>
                                    <SelectContent>{services.map((s) => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}</SelectContent>
                                </Select>
                            )}
                            <Button type="button" variant="outline" size="sm" onClick={addItem}><Plus className="size-3.5" /> Item</Button>
                        </div>
                    </div>
                    <div className="space-y-2">
                        {data.items.map((item, i) => (
                            <div key={i} className="flex items-start gap-2 rounded-lg border p-3">
                                <div className="flex-1 grid grid-cols-1 gap-2 sm:grid-cols-6">
                                    <Input placeholder="Title" value={item.title} onChange={(e) => setItem(i, 'title', e.target.value)} className="sm:col-span-2 text-sm" />
                                    <Input type="number" min="0" step="0.5" value={item.quantity} onChange={(e) => setItem(i, 'quantity', e.target.value)} placeholder="Qty" className="text-sm" />
                                    <CurrencyInput value={item.unit_price} onValueChange={(v) => setItem(i, 'unit_price', v)} placeholder="Price" className="text-sm" />
                                    <Input type="number" min="0" step="0.5" value={item.estimated_hours} onChange={(e) => setItem(i, 'estimated_hours', e.target.value)} placeholder="Est. hrs" className="text-sm" />
                                    <CurrencyInput value={item.cost_rate} onValueChange={(v) => setItem(i, 'cost_rate', v)} placeholder="Cost/hr" className="text-sm" />
                                </div>
                                <Button type="button" variant="ghost" size="icon" className="size-8 text-destructive" onClick={() => removeItem(i)} disabled={data.items.length <= 1}>
                                    <Trash className="size-3.5" />
                                </Button>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                        <Label>Discount</Label>
                        <div className="flex gap-2">
                            <Select value={data.discount_type} onValueChange={(v) => setData('discount_type', v)}>
                                <SelectTrigger className="w-[120px]"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">None</SelectItem>
                                    <SelectItem value="fixed">Fixed</SelectItem>
                                    <SelectItem value="percentage">%</SelectItem>
                                </SelectContent>
                            </Select>
                            {data.discount_type !== 'none' && (
                                data.discount_type === 'fixed' ? (
                                    <CurrencyInput value={data.discount_value} onValueChange={(v) => setData('discount_value', v)} />
                                ) : (
                                    <Input type="number" min="0" max="100" step="0.01" value={data.discount_value} onChange={(e) => setData('discount_value', e.target.value)} />
                                )
                            )}
                        </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Tax Rate (%)</Label>
                        <Input type="number" min="0" step="0.1" value={data.tax_rate} onChange={(e) => setData('tax_rate', e.target.value)} />
                    </div>
                    <div className="flex flex-col justify-end gap-1 text-right text-sm">
                        <div>Subtotal: {formatCurrency(subtotal)}</div>
                        {discountAmount > 0 && <div className="text-red-600">Discount: -{formatCurrency(discountAmount)}</div>}
                        {taxAmount > 0 && <div>Tax: {formatCurrency(taxAmount)}</div>}
                        <div className="text-base font-semibold">Total: {formatCurrency(total)}</div>
                        {totalEstimatedHours > 0 && (
                            <div className="text-xs text-muted-foreground">Est. Hours: {totalEstimatedHours.toFixed(1)}h</div>
                        )}
                        {totalEstimatedCost > 0 && (
                            <div className="text-xs text-muted-foreground">Est. Cost: {formatCurrency(totalEstimatedCost)}</div>
                        )}
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Terms & Conditions</Label>
                    <Textarea rows={3} value={data.terms} onChange={(e) => setData('terms', e.target.value)} />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Notes</Label>
                    <Textarea rows={2} value={data.notes} onChange={(e) => setData('notes', e.target.value)} />
                </div>

                <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={() => router.visit(index().url)}>Cancel</Button>
                    <Button type="submit" disabled={processing}>
                        {processing && <LoaderCircle className="size-4 animate-spin" />}
                        Save
                    </Button>
                </div>
            </form>
        </div>
    );
}

ProposalTemplateForm.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
