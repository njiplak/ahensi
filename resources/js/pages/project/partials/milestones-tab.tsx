import { Calendar, Check, CheckCircle2, Pencil, Plus, RotateCcw, Send, Trash } from 'lucide-react';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';

import { DeleteDialog } from '@/components/delete-dialog';
import { Button } from '@/components/ui/button';
import { jsonHeaders } from '@/lib/csrf';
import { destroy, fetch as fetchMilestones } from '@/routes/backoffice/milestone';
import type { Milestone } from '@/types/milestone';
import type { Project } from '@/types/project';

import MilestoneFormDialog from './milestone-form-dialog';

const statusConfig: Record<string, { label: string; className: string }> = {
    pending: {
        label: 'Pending',
        className: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    },
    in_progress: {
        label: 'In Progress',
        className: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    },
    in_review: {
        label: 'In Review',
        className: 'bg-purple-50 text-purple-700 ring-purple-600/20',
    },
    approved: {
        label: 'Approved',
        className: 'bg-green-50 text-green-700 ring-green-600/20',
    },
    revision_requested: {
        label: 'Revision Requested',
        className: 'bg-orange-50 text-orange-700 ring-orange-600/20',
    },
    completed: {
        label: 'Completed',
        className: 'bg-green-50 text-green-700 ring-green-600/20',
    },
};

function formatDate(date: string | null): string {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function formatCurrency(amount: number | null): string {
    if (amount === null || amount === undefined) return '';
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

type Props = {
    project: Project;
};

export default function MilestonesTab({ project }: Props) {
    const [milestones, setMilestones] = useState<Milestone[]>(
        project.milestones ?? [],
    );
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<Milestone | null>(null);
    const [deleteId, setDeleteId] = useState<number | null>(null);

    const reload = useCallback(async () => {
        const response = await fetch(
            fetchMilestones(project.id, {
                query: { per_page: 100, sort: 'sort_order' },
            }).url,
        );
        const json = await response.json();
        setMilestones(json.items ?? []);
    }, [project.id]);

    const onFormSuccess = () => {
        toast.success('Success...');
        reload();
    };

    const openCreate = () => {
        setEditing(null);
        setDialogOpen(true);
    };

    const openEdit = (milestone: Milestone) => {
        setEditing(milestone);
        setDialogOpen(true);
    };

    const onDelete = async (e: { preventDefault: () => void }) => {
        e.preventDefault();
        if (deleteId === null) return;

        const response = await fetch(
            destroy({ projectId: project.id, id: deleteId }).url,
            {
                method: 'DELETE',
                headers: jsonHeaders(),
            },
        );

        if (response.ok) {
            toast.success('Milestone deleted.');
            setDeleteId(null);
            reload();
        } else {
            const body = await response.json().catch(() => ({}));
            toast.error(body.message ?? 'Failed to delete milestone.');
        }
    };

    const submitForReview = async (milestoneId: number) => {
        const response = await fetch(
            `/backoffice/project/${project.id}/milestone/${milestoneId}/submit-review`,
            { method: 'PATCH', headers: jsonHeaders() },
        );
        if (response.ok) {
            toast.success('Submitted for client review.');
            reload();
        } else {
            const body = await response.json().catch(() => ({}));
            toast.error(body.message ?? 'Failed to submit for review.');
        }
    };

    return (
        <>
            <DeleteDialog
                id={deleteId}
                onDelete={onDelete}
                onOpenChange={setDeleteId}
            />
            <MilestoneFormDialog
                projectId={project.id}
                milestone={editing}
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSuccess={onFormSuccess}
            />

            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold">Milestones</h2>
                        <p className="text-sm text-muted-foreground">
                            Manage project phases and deliverable groups
                        </p>
                    </div>
                    <Button onClick={openCreate}>
                        <Plus className="size-4" />
                        <span className="hidden sm:inline">Add Milestone</span>
                    </Button>
                </div>

                {milestones.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
                        <p className="text-sm text-muted-foreground">
                            No milestones yet. Create one to start organizing this project.
                        </p>
                        <Button
                            variant="outline"
                            className="mt-3"
                            onClick={openCreate}
                        >
                            <Plus className="size-4" />
                            Add First Milestone
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {milestones.map((milestone) => {
                            const config = statusConfig[milestone.status] ?? statusConfig.pending;

                            return (
                                <div
                                    key={milestone.id}
                                    className="flex items-center gap-3 rounded-lg border border-border bg-card p-4 shadow-sm transition-colors hover:bg-accent/50"
                                >
                                    <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-medium text-muted-foreground">
                                        {milestone.sort_order}
                                    </div>

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2">
                                            <span className="truncate text-sm font-medium">
                                                {milestone.name}
                                            </span>
                                            <span
                                                className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${config.className}`}
                                            >
                                                {config.label}
                                            </span>
                                            {(milestone as any).revision_count > 0 && (
                                                <span className="inline-flex items-center rounded-full bg-orange-50 px-1.5 py-0.5 text-xs font-medium text-orange-700 ring-1 ring-inset ring-orange-600/20">
                                                    <RotateCcw className="size-3" />
                                                    Rev {(milestone as any).revision_count}
                                                </span>
                                            )}
                                            {milestone.invoice_id && (
                                                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                                                    <Check className="size-3" />
                                                    Billed
                                                </span>
                                            )}
                                        </div>
                                        {milestone.amount != null && milestone.amount > 0 && (
                                            <div className="mt-0.5 text-xs font-medium text-muted-foreground">
                                                {formatCurrency(milestone.amount)}
                                            </div>
                                        )}
                                        {(milestone.start_date || milestone.due_date) && (
                                            <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                                                <Calendar className="size-3" />
                                                {milestone.start_date && milestone.due_date ? (
                                                    <>
                                                        {formatDate(milestone.start_date)}
                                                        <span className="mx-0.5">—</span>
                                                        {formatDate(milestone.due_date)}
                                                    </>
                                                ) : milestone.start_date ? (
                                                    <>Starts {formatDate(milestone.start_date)}</>
                                                ) : (
                                                    <>Due {formatDate(milestone.due_date)}</>
                                                )}
                                            </div>
                                        )}
                                        {milestone.description && (
                                            <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                                                {milestone.description}
                                            </p>
                                        )}
                                    </div>

                                    <div className="flex shrink-0 items-center gap-1">
                                        {(milestone.status === 'in_progress' || milestone.status === 'revision_requested') && (
                                            <Button
                                                variant="outline"
                                                size="xs"
                                                className="gap-1 text-xs"
                                                onClick={() => submitForReview(milestone.id)}
                                            >
                                                <Send className="size-3" />
                                                Submit for Review
                                            </Button>
                                        )}
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8"
                                            onClick={() => openEdit(milestone)}
                                        >
                                            <Pencil className="size-3.5" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8 text-destructive hover:text-destructive"
                                            onClick={() => setDeleteId(milestone.id)}
                                        >
                                            <Trash className="size-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </>
    );
}
