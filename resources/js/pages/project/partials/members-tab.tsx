import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { DeleteDialog } from '@/components/delete-dialog';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { jsonHeaders } from '@/lib/csrf';
import type { Project } from '@/types/project';
import type { ProjectMember } from '@/types/project-member';
import type { TeamMember } from '@/types/team';

import MemberFormDialog from './member-form-dialog';

const roleColors: Record<string, string> = {
    lead: 'bg-purple-50 text-purple-700 ring-purple-600/20',
    member: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    reviewer: 'bg-orange-50 text-orange-700 ring-orange-600/20',
};

function formatCurrency(amount: string | number | null): string {
    if (amount === null || amount === undefined || amount === '') return '-';
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(Number(amount));
}

type Props = {
    project: Project;
    allMembers: TeamMember[];
};

export default function MembersTab({ project, allMembers }: Props) {
    const [members, setMembers] = useState<ProjectMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<ProjectMember | null>(null);
    const [deleteId, setDeleteId] = useState<number | null>(null);

    const reload = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`/backoffice/project/${project.id}/member/fetch`);
            const json = await res.json();
            setMembers(json.data ?? []);
        } finally {
            setLoading(false);
        }
    }, [project.id]);

    useEffect(() => {
        reload();
    }, [reload]);

    const onFormSuccess = () => {
        toast.success('Member updated.');
        reload();
    };

    const onDelete = async () => {
        if (!deleteId) return;
        try {
            const res = await fetch(`/backoffice/project/${project.id}/member/${deleteId}`, {
                method: 'DELETE',
                headers: jsonHeaders(),
            });
            if (res.ok) {
                toast.success('Member removed.');
                reload();
            } else {
                toast.error('Failed to remove member.');
            }
        } finally {
            setDeleteId(null);
        }
    };

    const existingUserIds = members.map((m) => m.user_id);

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                    Team members assigned to this project with their weekly allocation.
                </p>
                <Button size="sm" onClick={() => { setEditing(null); setDialogOpen(true); }}>
                    <Plus className="size-4" />
                    Add Member
                </Button>
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
                    Loading members...
                </div>
            ) : members.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed py-12 text-muted-foreground">
                    <Users className="size-8" />
                    <p className="text-sm">No members assigned yet.</p>
                    <Button
                        size="sm"
                        variant="outline"
                        onClick={() => { setEditing(null); setDialogOpen(true); }}
                    >
                        <Plus className="size-4" />
                        Add First Member
                    </Button>
                </div>
            ) : (
                <div className="rounded-xl border bg-card shadow-sm">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead className="text-right">Planned h/wk</TableHead>
                                <TableHead className="text-right">Actual h/wk</TableHead>
                                <TableHead>Utilization</TableHead>
                                <TableHead className="text-right">Rate</TableHead>
                                <TableHead className="text-right">Total Hours</TableHead>
                                <TableHead className="w-[80px]" />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {members.map((m) => {
                                const planned = m.planned_hours_per_week ?? 0;
                                const actual = m.actual_hours_this_week ?? 0;
                                const pct = planned > 0 ? Math.round((actual / planned) * 100) : 0;
                                const barWidth = planned > 0 ? Math.min((actual / planned) * 100, 100) : 0;
                                const barColor =
                                    actual > planned
                                        ? 'bg-red-500'
                                        : pct >= 80
                                          ? 'bg-orange-500'
                                          : 'bg-green-500';

                                return (
                                    <TableRow key={m.id}>
                                        <TableCell>
                                            <div>
                                                <div className="font-medium">{m.user?.name ?? '—'}</div>
                                                {m.user?.job_title && (
                                                    <div className="text-xs text-muted-foreground">
                                                        {m.user.job_title}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <span
                                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${roleColors[m.role] ?? roleColors.member}`}
                                            >
                                                {m.role}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-right font-medium tabular-nums">
                                            {planned > 0 ? `${planned}h` : '-'}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {actual > 0 ? `${actual}h` : '-'}
                                        </TableCell>
                                        <TableCell>
                                            {planned > 0 ? (
                                                <div className="flex items-center gap-2">
                                                    <div className="h-1.5 w-16 rounded-full bg-muted">
                                                        <div
                                                            className={`h-full rounded-full ${barColor}`}
                                                            style={{ width: `${barWidth}%` }}
                                                        />
                                                    </div>
                                                    <span
                                                        className={`text-xs tabular-nums ${actual > planned ? 'text-red-600' : ''}`}
                                                    >
                                                        {pct}%
                                                    </span>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-muted-foreground">—</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {m.hourly_rate ? formatCurrency(m.hourly_rate) : '-'}
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {(m.actual_hours_total ?? 0) > 0
                                                ? `${m.actual_hours_total}h`
                                                : '-'}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon-xs"
                                                    onClick={() => {
                                                        setEditing(m);
                                                        setDialogOpen(true);
                                                    }}
                                                >
                                                    <Pencil className="size-3.5" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon-xs"
                                                    onClick={() => setDeleteId(m.id)}
                                                >
                                                    <Trash2 className="size-3.5 text-destructive" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            )}

            <MemberFormDialog
                projectId={project.id}
                member={editing}
                availableUsers={allMembers}
                existingUserIds={existingUserIds}
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSuccess={onFormSuccess}
            />

            <DeleteDialog
                id={deleteId}
                onDelete={onDelete}
                onOpenChange={setDeleteId}
            />
        </div>
    );
}
