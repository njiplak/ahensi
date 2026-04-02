import { AlertTriangle, LoaderCircle } from 'lucide-react';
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
import { jsonHeaders } from '@/lib/csrf';
import type { ProjectMember } from '@/types/project-member';
import type { TeamMember } from '@/types/team';
import { toast } from 'sonner';

type FormData = {
    user_id: string;
    role: string;
    planned_hours_per_week: string;
    hourly_rate: string;
};

type Props = {
    projectId: number;
    member: ProjectMember | null;
    availableUsers: TeamMember[];
    existingUserIds: number[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: () => void;
};

const emptyForm: FormData = {
    user_id: '',
    role: 'member',
    planned_hours_per_week: '',
    hourly_rate: '',
};

export default function MemberFormDialog({
    projectId,
    member,
    availableUsers,
    existingUserIds,
    open,
    onOpenChange,
    onSuccess,
}: Props) {
    const [data, setData] = useState<FormData>(emptyForm);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);
    const [capacityInfo, setCapacityInfo] = useState<{
        capacity: number;
        allocated: number;
        available: number;
        status: string;
    } | null>(null);

    useEffect(() => {
        if (open) {
            setErrors({});
            setCapacityInfo(null);
            if (member) {
                setData({
                    user_id: member.user_id.toString(),
                    role: member.role,
                    planned_hours_per_week: member.planned_hours_per_week?.toString() ?? '',
                    hourly_rate: member.hourly_rate?.toString() ?? '',
                });
            } else {
                setData(emptyForm);
            }
        }
    }, [open, member]);

    useEffect(() => {
        if (!data.user_id || !open) {
            setCapacityInfo(null);
            return;
        }
        let cancelled = false;
        fetch(`/backoffice/project/${projectId}/member/capacity-check/${data.user_id}`)
            .then((r) => r.ok ? r.json() : null)
            .then((json) => {
                if (!cancelled && json) setCapacityInfo(json);
            })
            .catch(() => {});
        return () => { cancelled = true; };
    }, [data.user_id, open, projectId]);

    const setField = <K extends keyof FormData>(key: K, value: FormData[K]) => {
        setData((prev) => ({ ...prev, [key]: value }));
    };

    const selectableUsers = availableUsers.filter(
        (u) => !existingUserIds.includes(u.id),
    );

    const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        const url = member
            ? `/backoffice/project/${projectId}/member/${member.id}`
            : `/backoffice/project/${projectId}/member`;

        const method = member ? 'PUT' : 'POST';

        const payload = {
            user_id: data.user_id ? Number(data.user_id) : null,
            role: data.role,
            planned_hours_per_week: data.planned_hours_per_week ? Number(data.planned_hours_per_week) : null,
            hourly_rate: data.hourly_rate ? Number(data.hourly_rate) : null,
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
                        flat[key] = Array.isArray(messages) ? messages[0] : String(messages);
                    }
                    setErrors(flat);
                } else {
                    setErrors({ _general: body.message ?? `Request failed (${response.status})` });
                }
                return;
            }

            const body = await response.json().catch(() => ({}));
            if (body.warning) {
                toast.warning(body.warning);
            }

            onOpenChange(false);
            onSuccess();
        } finally {
            setProcessing(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{member ? 'Edit Member' : 'Add Member'}</DialogTitle>
                </DialogHeader>

                <form onSubmit={onSubmit} className="space-y-4">
                    {errors._general && (
                        <p className="text-sm text-destructive">{errors._general}</p>
                    )}

                    {!member && (
                        <div className="flex flex-col gap-1.5">
                            <Label>Team Member</Label>
                            <Select value={data.user_id} onValueChange={(v) => setField('user_id', v)}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a member" />
                                </SelectTrigger>
                                <SelectContent>
                                    {selectableUsers.map((u) => (
                                        <SelectItem key={u.id} value={u.id.toString()}>
                                            {u.name}
                                            {u.job_title ? ` — ${u.job_title}` : ''}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={errors.user_id} />
                        </div>
                    )}

                    {capacityInfo && (capacityInfo.status === 'overbooked' || capacityInfo.status === 'near_capacity') && (
                        <div className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${
                            capacityInfo.status === 'overbooked'
                                ? 'border-red-200 bg-red-50 text-red-800'
                                : 'border-orange-200 bg-orange-50 text-orange-800'
                        }`}>
                            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                            <div>
                                <span className="font-medium">
                                    {capacityInfo.status === 'overbooked' ? 'Overbooked' : 'Near capacity'}
                                </span>
                                <span className="ml-1">
                                    — {capacityInfo.allocated}h allocated of {capacityInfo.capacity}h capacity
                                    ({capacityInfo.available > 0 ? `${capacityInfo.available}h available` : 'no availability'})
                                </span>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-col gap-1.5">
                        <Label>Role</Label>
                        <Select value={data.role} onValueChange={(v) => setField('role', v)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select role" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="lead">Lead</SelectItem>
                                <SelectItem value="member">Member</SelectItem>
                                <SelectItem value="reviewer">Reviewer</SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors.role} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="flex flex-col gap-1.5">
                            <Label>Planned Hours/Week</Label>
                            <Input
                                type="number"
                                step="0.5"
                                min="0"
                                max="168"
                                value={data.planned_hours_per_week}
                                onChange={(e) => setField('planned_hours_per_week', e.target.value)}
                                placeholder="e.g. 20"
                            />
                            <InputError message={errors.planned_hours_per_week} />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Hourly Rate (IDR)</Label>
                            <Input
                                type="number"
                                min="0"
                                value={data.hourly_rate}
                                onChange={(e) => setField('hourly_rate', e.target.value)}
                                placeholder="Override rate"
                            />
                            <InputError message={errors.hourly_rate} />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing && <LoaderCircle className="size-4 animate-spin" />}
                            {member ? 'Update' : 'Add'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
