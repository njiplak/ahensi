import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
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
import { jsonHeaders } from '@/lib/csrf';
import { store, update } from '@/routes/backoffice/milestone';
import type { Milestone } from '@/types/milestone';

type MilestoneFormData = {
    name: string;
    description: string;
    amount: string;
    status: string;
    sort_order: number;
    start_date: string;
    due_date: string;
};

type Props = {
    projectId: number;
    milestone: Milestone | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: () => void;
};

const emptyForm: MilestoneFormData = {
    name: '',
    description: '',
    amount: '',
    status: 'pending',
    sort_order: 0,
    start_date: '',
    due_date: '',
};

export default function MilestoneFormDialog({
    projectId,
    milestone,
    open,
    onOpenChange,
    onSuccess,
}: Props) {
    const [data, setData] = useState<MilestoneFormData>(emptyForm);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        if (open) {
            setErrors({});
            if (milestone) {
                setData({
                    name: milestone.name,
                    description: milestone.description ?? '',
                    amount: milestone.amount != null ? String(milestone.amount) : '',
                    status: milestone.status,
                    sort_order: milestone.sort_order,
                    start_date: milestone.start_date ?? '',
                    due_date: milestone.due_date ?? '',
                });
            } else {
                setData(emptyForm);
            }
        }
    }, [open, milestone]);

    const setField = <K extends keyof MilestoneFormData>(
        key: K,
        value: MilestoneFormData[K],
    ) => {
        setData((prev) => ({ ...prev, [key]: value }));
    };

    const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        const url = milestone
            ? update({ projectId, id: milestone.id }).url
            : store(projectId).url;

        const method = milestone ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method,
                headers: jsonHeaders(),
                body: JSON.stringify(data),
            });

            if (!response.ok) {
                const body = await response.json().catch(() => ({}));
                if (body.errors) {
                    const flat: Record<string, string> = {};
                    for (const [key, messages] of Object.entries(body.errors)) {
                        flat[key] = Array.isArray(messages) ? messages[0] : String(messages);
                    }
                    setErrors(flat);
                } else {
                    setErrors({
                        _general: body.message ?? `Request failed (${response.status})`,
                    });
                }
                return;
            }

            onOpenChange(false);
            onSuccess();
        } finally {
            setProcessing(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>
                        {milestone ? 'Edit Milestone' : 'New Milestone'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={onSubmit} className="space-y-4">
                    {errors._general && (
                        <p className="text-sm text-destructive">{errors._general}</p>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label>Name</Label>
                            <Input
                                value={data.name}
                                onChange={(e) => setField('name', e.target.value)}
                                placeholder="e.g. Discovery, Design, Development"
                            />
                            <InputError message={errors.name} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Status</Label>
                            <Select
                                value={data.status}
                                onValueChange={(value) => setField('status', value)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="pending">Pending</SelectItem>
                                    <SelectItem value="in_progress">In Progress</SelectItem>
                                    <SelectItem value="in_review">In Review</SelectItem>
                                    <SelectItem value="approved">Approved</SelectItem>
                                    <SelectItem value="revision_requested">Revision Requested</SelectItem>
                                    <SelectItem value="completed">Completed</SelectItem>
                                </SelectContent>
                            </Select>
                            <InputError message={errors.status} />
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>Description</Label>
                        <Textarea
                            rows={3}
                            value={data.description}
                            onChange={(e) => setField('description', e.target.value)}
                            placeholder="What this phase covers..."
                        />
                        <InputError message={errors.description} />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>Amount (IDR)</Label>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={data.amount}
                            onChange={(e) => setField('amount', e.target.value)}
                            placeholder="Leave empty if not billable"
                        />
                        <InputError message={errors.amount} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="flex flex-col gap-1.5">
                            <Label>Sort Order</Label>
                            <Input
                                type="number"
                                min="0"
                                value={data.sort_order}
                                onChange={(e) =>
                                    setField('sort_order', parseInt(e.target.value) || 0)
                                }
                            />
                            <InputError message={errors.sort_order} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Start Date</Label>
                            <Input
                                type="date"
                                value={data.start_date}
                                onChange={(e) => setField('start_date', e.target.value)}
                            />
                            <InputError message={errors.start_date} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Due Date</Label>
                            <Input
                                type="date"
                                value={data.due_date}
                                onChange={(e) => setField('due_date', e.target.value)}
                            />
                            <InputError message={errors.due_date} />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing && (
                                <LoaderCircle className="size-4 animate-spin" />
                            )}
                            {milestone ? 'Update' : 'Create'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
