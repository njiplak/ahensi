import { router } from '@inertiajs/react';
import { LoaderCircle, Plus, Trash } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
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
import { jsonHeaders } from '@/lib/csrf';
import { index } from '@/routes/backoffice/project-template';

type MilestoneItem = {
    name: string;
    description: string;
};

type Template = {
    id: number;
    name: string;
    description: string | null;
    type: string;
    estimated_hours: number | string | null;
    milestones?: MilestoneItem[];
};

type Props = {
    template?: Template;
};

export default function ProjectTemplateForm({ template }: Props) {
    const [name, setName] = useState(template?.name ?? '');
    const [description, setDescription] = useState(template?.description ?? '');
    const [type, setType] = useState(template?.type ?? 'fixed_price');
    const [estimatedHours, setEstimatedHours] = useState(template?.estimated_hours?.toString() ?? '');
    const [milestones, setMilestones] = useState<MilestoneItem[]>(
        template?.milestones?.map((m) => ({ name: m.name, description: m.description ?? '' })) ?? [{ name: '', description: '' }],
    );
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    const setMilestone = (i: number, key: keyof MilestoneItem, value: string) => {
        const items = [...milestones];
        items[i] = { ...items[i], [key]: value };
        setMilestones(items);
    };

    const onSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        const url = template
            ? `/backoffice/project-template/${template.id}`
            : '/backoffice/project-template';
        const method = template ? 'PUT' : 'POST';

        try {
            const res = await fetch(url, {
                method,
                headers: jsonHeaders(),
                body: JSON.stringify({
                    name,
                    description: description || null,
                    type,
                    estimated_hours: estimatedHours ? Number(estimatedHours) : null,
                    milestones: milestones.filter((m) => m.name.trim()),
                }),
            });

            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
                if (body.errors) {
                    const flat: Record<string, string> = {};
                    for (const [key, messages] of Object.entries(body.errors)) {
                        flat[key] = Array.isArray(messages) ? messages[0] : String(messages);
                    }
                    setErrors(flat);
                } else {
                    setErrors({ _general: body.message ?? `Request failed (${res.status})` });
                }
                return;
            }

            toast.success(template ? 'Template updated.' : 'Template created.');
            router.visit(index().url);
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-sm">
            <h1 className="text-xl font-semibold">{template ? 'Edit Template' : 'New Project Template'}</h1>

            <form onSubmit={onSubmit} className="space-y-4">
                {errors._general && <p className="text-sm text-destructive">{errors._general}</p>}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Name</Label>
                        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Standard Website Build" />
                        <InputError message={errors.name} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Project Type</Label>
                        <Select value={type} onValueChange={setType}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="fixed_price">Fixed Price</SelectItem>
                                <SelectItem value="hourly">Hourly</SelectItem>
                                <SelectItem value="retainer">Retainer</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Estimated Hours</Label>
                        <Input type="number" min="0" step="0.5" value={estimatedHours} onChange={(e) => setEstimatedHours(e.target.value)} placeholder="Optional" />
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Description</Label>
                    <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What this template is for..." />
                </div>

                <div>
                    <div className="mb-2 flex items-center justify-between">
                        <Label>Milestones</Label>
                        <Button type="button" variant="outline" size="sm" onClick={() => setMilestones([...milestones, { name: '', description: '' }])}>
                            <Plus className="size-3.5" /> Milestone
                        </Button>
                    </div>
                    <div className="space-y-2">
                        {milestones.map((m, i) => (
                            <div key={i} className="flex items-start gap-2 rounded-lg border p-3">
                                <div className="flex-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    <Input placeholder="Milestone name" value={m.name} onChange={(e) => setMilestone(i, 'name', e.target.value)} className="text-sm" />
                                    <Input placeholder="Description (optional)" value={m.description} onChange={(e) => setMilestone(i, 'description', e.target.value)} className="text-sm" />
                                </div>
                                <Button type="button" variant="ghost" size="icon" className="size-8 text-destructive" onClick={() => setMilestones(milestones.filter((_, j) => j !== i))} disabled={milestones.length <= 1}>
                                    <Trash className="size-3.5" />
                                </Button>
                            </div>
                        ))}
                    </div>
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

ProjectTemplateForm.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
