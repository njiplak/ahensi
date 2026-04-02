import { Link, router, useForm } from '@inertiajs/react';
import { LoaderCircle, Plus, Trash2 } from 'lucide-react';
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
import { index, show, store, update } from '@/routes/backoffice/project';
import type { Project } from '@/types/project';

type ClientOption = {
    id: number;
    name: string;
};

type MilestoneItem = {
    name: string;
    description: string;
    amount: string | number;
    sort_order: number;
};

type Prefill = {
    proposal_id?: number;
    client_id?: number;
    name?: string;
    description?: string;
    budget_amount?: number;
    type?: string;
    status?: string;
    priority?: string;
    milestones?: MilestoneItem[];
};

type Props = {
    project?: Project;
    clients?: ClientOption[];
    prefill?: Prefill;
    existingProject?: { id: number; name: string } | null;
};

export default function ProjectForm({ project, clients = [], prefill, existingProject }: Props) {
    const hasPrefill = prefill && Object.keys(prefill).length > 0;

    const initialData = hasPrefill
        ? {
              code: '',
              client_id: prefill.client_id ? String(prefill.client_id) : '',
              proposal_id: prefill.proposal_id ?? null,
              name: prefill.name ?? '',
              description: prefill.description ?? '',
              type: prefill.type ?? 'fixed_price',
              status: prefill.status ?? 'draft',
              priority: prefill.priority ?? 'medium',
              budget_amount: prefill.budget_amount ?? '',
              hourly_rate: '',
              estimated_hours: '',
              retainer_monthly_amount: '',
              retainer_hours_bank: '',
              retainer_rollover_enabled: false,
              retainer_max_rollover_hours: '',
              start_date: '',
              due_date: '',
              milestones: (prefill.milestones ?? []).map((m, i) => ({
                  name: m.name,
                  description: m.description ?? '',
                  amount: m.amount ?? '',
                  sort_order: m.sort_order ?? i,
              })),
          }
        : project
          ? { ...project, milestones: [] as MilestoneItem[] }
          : {
                code: '',
                client_id: '',
                name: '',
                description: '',
                type: 'fixed_price',
                status: 'draft',
                priority: 'medium',
                budget_amount: '',
                hourly_rate: '',
                estimated_hours: '',
                retainer_monthly_amount: '',
                retainer_hours_bank: '',
                retainer_rollover_enabled: false,
                retainer_max_rollover_hours: '',
                start_date: '',
                due_date: '',
                proposal_id: null as number | null,
                milestones: [] as MilestoneItem[],
            };

    const { data, setData, post, put, errors, processing } = useForm(initialData);

    const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (project) {
            put(update(project.id).url, FormResponse);
        } else {
            post(store().url, FormResponse);
        }
    };

    const onCancel = () => {
        if (project) {
            router.visit(show(project.id).url);
        } else {
            router.visit(index().url);
        }
    };

    const addMilestone = () => {
        setData('milestones', [
            ...data.milestones,
            { name: '', description: '', amount: '', sort_order: data.milestones.length },
        ]);
    };

    const updateMilestone = (idx: number, field: keyof MilestoneItem, value: string | number) => {
        const updated = [...data.milestones];
        updated[idx] = { ...updated[idx], [field]: value };
        setData('milestones', updated);
    };

    const removeMilestone = (idx: number) => {
        setData(
            'milestones',
            data.milestones.filter((_, i) => i !== idx),
        );
    };

    return (
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm">
            <h1 className="text-xl font-semibold">
                {project ? 'Edit Project' : hasPrefill ? 'New Project from Proposal' : 'New Project'}
            </h1>

            {existingProject && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
                    A project has already been created from this proposal:{' '}
                    <Link
                        href={show(existingProject.id).url}
                        className="font-medium underline"
                    >
                        {existingProject.name}
                    </Link>
                </div>
            )}

            <form onSubmit={onSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Code</Label>
                        <Input
                            value={data.code}
                            onChange={(e) => setData('code', e.target.value)}
                            placeholder="PRJ-0001"
                        />
                        <InputError message={errors?.code} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Client</Label>
                        <Select
                            value={String(data.client_id)}
                            onValueChange={(value) => setData('client_id', value as any)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select client" />
                            </SelectTrigger>
                            <SelectContent>
                                {clients.map((client) => (
                                    <SelectItem key={client.id} value={String(client.id)}>
                                        {client.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.client_id} />
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Name</Label>
                    <Input
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                    />
                    <InputError message={errors?.name} />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Description</Label>
                    <Textarea
                        rows={3}
                        value={data.description ?? ''}
                        onChange={(e) => setData('description', e.target.value)}
                    />
                    <InputError message={errors?.description} />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-1.5">
                        <Label>Type</Label>
                        <Select
                            value={data.type}
                            onValueChange={(value) => setData('type', value)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="fixed_price">Fixed Price</SelectItem>
                                <SelectItem value="hourly">Hourly</SelectItem>
                                <SelectItem value="retainer">Retainer</SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.type} />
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
                                <SelectItem value="draft">Draft</SelectItem>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="on_hold">On Hold</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                                <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.status} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Priority</Label>
                        <Select
                            value={data.priority}
                            onValueChange={(value) => setData('priority', value)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select priority" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="urgent">Urgent</SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.priority} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {(data.type === 'fixed_price' || data.type === 'hourly' || data.type === 'retainer') && (
                        <div className="flex flex-col gap-1.5">
                            <Label>Budget Amount</Label>
                            <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={data.budget_amount ?? ''}
                                onChange={(e) => setData('budget_amount', e.target.value as any)}
                            />
                            <InputError message={errors?.budget_amount} />
                        </div>
                    )}
                    {(data.type === 'hourly' || data.type === 'retainer') && (
                        <div className="flex flex-col gap-1.5">
                            <Label>Hourly Rate{data.type === 'retainer' ? ' (Overage)' : ''}</Label>
                            <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={data.hourly_rate ?? ''}
                                onChange={(e) => setData('hourly_rate', e.target.value as any)}
                            />
                            <InputError message={errors?.hourly_rate} />
                        </div>
                    )}
                    <div className="flex flex-col gap-1.5">
                        <Label>Estimated Hours</Label>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={data.estimated_hours ?? ''}
                            onChange={(e) => setData('estimated_hours', e.target.value as any)}
                        />
                        <InputError message={errors?.estimated_hours} />
                    </div>
                </div>

                {data.type === 'retainer' && (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label>Monthly Retainer Amount</Label>
                            <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={data.retainer_monthly_amount ?? ''}
                                onChange={(e) => setData('retainer_monthly_amount', e.target.value as any)}
                            />
                            <InputError message={errors?.retainer_monthly_amount} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Monthly Hours Bank</Label>
                            <Input
                                type="number"
                                step="0.01"
                                min="0"
                                value={data.retainer_hours_bank ?? ''}
                                onChange={(e) => setData('retainer_hours_bank', e.target.value as any)}
                            />
                            <InputError message={errors?.retainer_hours_bank} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Hour Rollover</Label>
                            <Select
                                value={data.retainer_rollover_enabled ? 'yes' : 'no'}
                                onValueChange={(v) => setData('retainer_rollover_enabled', v === 'yes')}
                            >
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="no">Disabled</SelectItem>
                                    <SelectItem value="yes">Enabled</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        {data.retainer_rollover_enabled && (
                            <div className="flex flex-col gap-1.5">
                                <Label>Max Rollover Hours</Label>
                                <Input
                                    type="number"
                                    step="0.5"
                                    min="0"
                                    value={data.retainer_max_rollover_hours ?? ''}
                                    onChange={(e) => setData('retainer_max_rollover_hours', e.target.value as any)}
                                    placeholder="Unlimited"
                                />
                            </div>
                        )}
                    </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Start Date</Label>
                        <Input
                            type="date"
                            value={data.start_date ?? ''}
                            onChange={(e) => setData('start_date', e.target.value)}
                        />
                        <InputError message={errors?.start_date} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Due Date</Label>
                        <Input
                            type="date"
                            value={data.due_date ?? ''}
                            onChange={(e) => setData('due_date', e.target.value)}
                        />
                        <InputError message={errors?.due_date} />
                    </div>
                </div>

                {!project && (
                    <div className="flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                            <Label className="text-base">Milestones</Label>
                            <Button type="button" variant="outline" size="sm" onClick={addMilestone}>
                                <Plus className="size-4" />
                                Add Milestone
                            </Button>
                        </div>

                        {data.milestones.length > 0 && (
                            <div className="space-y-3">
                                {data.milestones.map((milestone, idx) => (
                                    <div
                                        key={idx}
                                        className="grid grid-cols-[1fr_1fr_auto_auto] items-start gap-3 rounded-lg border border-border bg-muted/30 p-3"
                                    >
                                        <div className="flex flex-col gap-1.5">
                                            <Label className="text-xs text-muted-foreground">Name</Label>
                                            <Input
                                                value={milestone.name}
                                                onChange={(e) => updateMilestone(idx, 'name', e.target.value)}
                                                placeholder="Milestone name"
                                            />
                                            <InputError
                                                message={errors?.[`milestones.${idx}.name` as keyof typeof errors]}
                                            />
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                            <Label className="text-xs text-muted-foreground">Description</Label>
                                            <Input
                                                value={milestone.description}
                                                onChange={(e) =>
                                                    updateMilestone(idx, 'description', e.target.value)
                                                }
                                                placeholder="Optional description"
                                            />
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                            <Label className="text-xs text-muted-foreground">Amount</Label>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                className="w-36"
                                                value={milestone.amount}
                                                onChange={(e) => updateMilestone(idx, 'amount', e.target.value)}
                                                placeholder="0"
                                            />
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                            <Label className="text-xs text-muted-foreground">&nbsp;</Label>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => removeMilestone(idx)}
                                                className="text-destructive hover:text-destructive"
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {data.milestones.length === 0 && (
                            <p className="text-sm text-muted-foreground">
                                No milestones yet. You can add them now or later from the project page.
                            </p>
                        )}
                    </div>
                )}

                <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onCancel}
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

ProjectForm.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
