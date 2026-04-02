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
import { index, store, update } from '@/routes/backoffice/service';
import type { Service } from '@/types/service';

type Props = {
    service?: Service;
};

export default function ServiceForm({ service }: Props) {
    const { data, setData, post, put, errors, processing } = useForm(
        service ?? {
            name: '',
            category: '',
            description: '',
            base_price: '',
            pricing_unit: 'project',
            status: 'active',
            sort_order: 0,
        },
    );

    const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (service) {
            put(update(service.id).url, FormResponse);
        } else {
            post(store().url, FormResponse);
        }
    };

    return (
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm">
            <h1 className="text-xl font-semibold">
                {service ? 'Edit Service' : 'New Service'}
            </h1>
            <form onSubmit={onSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Name</Label>
                        <Input
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="e.g. Website Development"
                        />
                        <InputError message={errors?.name} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Category</Label>
                        <Input
                            value={data.category ?? ''}
                            onChange={(e) => setData('category', e.target.value)}
                            placeholder="e.g. Development, Design, Marketing"
                        />
                        <InputError message={errors?.category} />
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Description</Label>
                    <Textarea
                        rows={3}
                        value={data.description ?? ''}
                        onChange={(e) => setData('description', e.target.value)}
                        placeholder="What this service includes..."
                    />
                    <InputError message={errors?.description} />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                        <Label>Base Price</Label>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={data.base_price ?? ''}
                            onChange={(e) => setData('base_price', e.target.value as any)}
                        />
                        <InputError message={errors?.base_price} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Pricing Unit</Label>
                        <Select
                            value={data.pricing_unit}
                            onValueChange={(value) => setData('pricing_unit', value)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select unit" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="project">Per Project</SelectItem>
                                <SelectItem value="hourly">Hourly</SelectItem>
                                <SelectItem value="monthly">Monthly</SelectItem>
                                <SelectItem value="per_page">Per Page</SelectItem>
                                <SelectItem value="per_post">Per Post</SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.pricing_unit} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Status</Label>
                        <Select
                            value={data.status}
                            onValueChange={(value) => setData('status', value)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="inactive">Inactive</SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.status} />
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Sort Order</Label>
                    <Input
                        type="number"
                        min="0"
                        value={data.sort_order}
                        onChange={(e) => setData('sort_order', parseInt(e.target.value) || 0)}
                        className="w-32"
                    />
                    <InputError message={errors?.sort_order} />
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => router.visit(index().url)}
                    >
                        Cancel
                    </Button>
                    <Button type="submit" disabled={processing}>
                        {processing && (
                            <LoaderCircle className="size-4 animate-spin" />
                        )}
                        Save
                    </Button>
                </div>
            </form>
        </div>
    );
}

ServiceForm.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
