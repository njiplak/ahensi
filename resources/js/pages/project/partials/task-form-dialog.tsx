import { Check, LoaderCircle } from 'lucide-react';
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
import type { Milestone } from '@/types/milestone';
import type { Task, TaskPriority, TaskStatus } from '@/types/task';
import type { TeamMember } from '@/types/team';

type TaskFormData = {
    name: string;
    description: string;
    milestone_id: string;
    status: TaskStatus;
    priority: TaskPriority;
    sort_order: number;
    estimated_hours: string;
    due_date: string;
    assignee_ids: number[];
};

type Props = {
    projectId: number;
    task: Task | null;
    milestones: Milestone[];
    members: TeamMember[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: () => void;
};

const emptyForm: TaskFormData = {
    name: '',
    description: '',
    milestone_id: '',
    status: 'todo',
    priority: 'medium',
    sort_order: 0,
    estimated_hours: '',
    due_date: '',
    assignee_ids: [],
};

export default function TaskFormDialog({
    projectId,
    task,
    milestones,
    members,
    open,
    onOpenChange,
    onSuccess,
}: Props) {
    const [data, setData] = useState<TaskFormData>(emptyForm);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        if (open) {
            setErrors({});
            if (task) {
                setData({
                    name: task.name,
                    description: task.description ?? '',
                    milestone_id: task.milestone_id?.toString() ?? '',
                    status: task.status,
                    priority: task.priority,
                    sort_order: task.sort_order,
                    estimated_hours: task.estimated_hours?.toString() ?? '',
                    due_date: task.due_date ?? '',
                    assignee_ids: task.assignees?.map((a) => a.id) ?? [],
                });
            } else {
                setData(emptyForm);
            }
        }
    }, [open, task]);

    const setField = <K extends keyof TaskFormData>(
        key: K,
        value: TaskFormData[K],
    ) => {
        setData((prev) => ({ ...prev, [key]: value }));
    };

    const toggleAssignee = (userId: number) => {
        setData((prev) => ({
            ...prev,
            assignee_ids: prev.assignee_ids.includes(userId)
                ? prev.assignee_ids.filter((id) => id !== userId)
                : [...prev.assignee_ids, userId],
        }));
    };

    const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        const url = task
            ? `/backoffice/project/${projectId}/task/${task.id}`
            : `/backoffice/project/${projectId}/task`;

        const method = task ? 'PUT' : 'POST';

        const payload = {
            ...data,
            milestone_id: data.milestone_id || null,
            estimated_hours: data.estimated_hours || null,
            due_date: data.due_date || null,
        };

        try {
            const response = await fetch(url, {
                method,
                headers: jsonHeaders(),
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const body = await response.json().catch(() => ({}));
                if (body.errors) {
                    const flat: Record<string, string> = {};
                    for (const [key, messages] of Object.entries(body.errors)) {
                        flat[key] = Array.isArray(messages)
                            ? messages[0]
                            : String(messages);
                    }
                    setErrors(flat);
                } else {
                    setErrors({
                        _general:
                            body.message ??
                            `Request failed (${response.status})`,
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
                        {task ? 'Edit Task' : 'New Task'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={onSubmit} className="space-y-4">
                    {errors._general && (
                        <p className="text-sm text-destructive">
                            {errors._general}
                        </p>
                    )}

                    <div className="flex flex-col gap-1.5">
                        <Label>Name</Label>
                        <Input
                            value={data.name}
                            onChange={(e) => setField('name', e.target.value)}
                            placeholder="e.g. Design homepage wireframe"
                        />
                        <InputError message={errors.name} />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>Description</Label>
                        <Textarea
                            rows={3}
                            value={data.description}
                            onChange={(e) =>
                                setField('description', e.target.value)
                            }
                            placeholder="What needs to be done..."
                        />
                        <InputError message={errors.description} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label>Status</Label>
                            <Select
                                value={data.status}
                                onValueChange={(v) =>
                                    setField('status', v as TaskStatus)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="todo">To Do</SelectItem>
                                    <SelectItem value="in_progress">
                                        In Progress
                                    </SelectItem>
                                    <SelectItem value="in_review">
                                        In Review
                                    </SelectItem>
                                    <SelectItem value="done">Done</SelectItem>
                                </SelectContent>
                            </Select>
                            <InputError message={errors.status} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Priority</Label>
                            <Select
                                value={data.priority}
                                onValueChange={(v) =>
                                    setField('priority', v as TaskPriority)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select priority" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="low">Low</SelectItem>
                                    <SelectItem value="medium">
                                        Medium
                                    </SelectItem>
                                    <SelectItem value="high">High</SelectItem>
                                    <SelectItem value="urgent">
                                        Urgent
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            <InputError message={errors.priority} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label>Milestone</Label>
                            <Select
                                value={data.milestone_id || 'none'}
                                onValueChange={(v) =>
                                    setField('milestone_id', v === 'none' ? '' : v)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="No milestone" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">
                                        No milestone
                                    </SelectItem>
                                    {milestones.map((m) => (
                                        <SelectItem
                                            key={m.id}
                                            value={m.id.toString()}
                                        >
                                            {m.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.milestone_id} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Due Date</Label>
                            <Input
                                type="date"
                                value={data.due_date}
                                onChange={(e) =>
                                    setField('due_date', e.target.value)
                                }
                            />
                            <InputError message={errors.due_date} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label>Estimated Hours</Label>
                            <Input
                                type="number"
                                step="0.5"
                                min="0"
                                value={data.estimated_hours}
                                onChange={(e) =>
                                    setField('estimated_hours', e.target.value)
                                }
                                placeholder="e.g. 4"
                            />
                            <InputError message={errors.estimated_hours} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Sort Order</Label>
                            <Input
                                type="number"
                                min="0"
                                value={data.sort_order}
                                onChange={(e) =>
                                    setField(
                                        'sort_order',
                                        parseInt(e.target.value) || 0,
                                    )
                                }
                            />
                            <InputError message={errors.sort_order} />
                        </div>
                    </div>

                    {members.length > 0 && (
                        <div className="flex flex-col gap-1.5">
                            <Label>Assignees</Label>
                            <div className="flex flex-wrap gap-2">
                                {members.map((member) => {
                                    const selected =
                                        data.assignee_ids.includes(member.id);
                                    return (
                                        <button
                                            key={member.id}
                                            type="button"
                                            onClick={() =>
                                                toggleAssignee(member.id)
                                            }
                                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                                                selected
                                                    ? 'bg-primary text-primary-foreground shadow-sm'
                                                    : 'bg-muted text-muted-foreground ring-1 ring-inset ring-border hover:bg-accent'
                                            }`}
                                        >
                                            {selected && <Check className="size-3" />}
                                            {member.name}
                                        </button>
                                    );
                                })}
                            </div>
                            <InputError message={errors.assignee_ids} />
                        </div>
                    )}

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
                            {task ? 'Update' : 'Create'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
