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
import { index, store, update } from '@/routes/backoffice/saas-startup';
import type { SaasStartup } from '@/types/saas-startup';

type LeadOption = { id: number; label: string };

type Props = {
    startup?: SaasStartup;
    leads?: LeadOption[];
    prefill?: Record<string, any>;
};

export default function SaasStartupForm({ startup, leads = [], prefill }: Props) {
    const initial = startup ?? prefill;

    const { data, setData, post, put, errors, processing } = useForm({
        code: initial?.code ?? '',
        name: initial?.name ?? '',
        description: initial?.description ?? '',
        lead_id: initial?.lead_id ?? '',
    });

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (startup) {
            put(update(startup.id).url, FormResponse);
        } else {
            post(store().url, FormResponse);
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                <div className="mb-4">
                    <h1 className="text-xl font-semibold">
                        {startup ? 'Edit Startup Plan' : 'New SaaS Startup'}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {startup
                            ? 'Update the startup plan details.'
                            : 'Create a new startup plan. You can fill in the sections after creating it.'}
                    </p>
                </div>

                <form onSubmit={onSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="flex flex-col gap-1.5">
                            <Label>Code</Label>
                            <Input
                                value={data.code}
                                onChange={(e) => setData('code', e.target.value)}
                                placeholder="e.g. SS-001"
                            />
                            <InputError message={errors?.code} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Name</Label>
                            <Input
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="e.g. Invoice Automation SaaS"
                            />
                            <InputError message={errors?.name} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Linked Lead (optional)</Label>
                            <Select
                                value={data.lead_id ? String(data.lead_id) : ''}
                                onValueChange={(v) => setData('lead_id', v as any)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Link to a lead" />
                                </SelectTrigger>
                                <SelectContent>
                                    {leads.map((l) => (
                                        <SelectItem key={l.id} value={String(l.id)}>
                                            {l.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors?.lead_id} />
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>Description (optional)</Label>
                        <Textarea
                            rows={3}
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            placeholder="Brief overview of the startup idea..."
                        />
                        <InputError message={errors?.description} />
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row">
                        <Button type="button" variant="outline" onClick={() => router.visit(index().url)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing && <LoaderCircle className="size-4 animate-spin" />}
                            {startup ? 'Save Changes' : 'Create & Start Planning'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}

SaasStartupForm.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
