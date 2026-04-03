import {
    AlertTriangle,
    Calendar,
    CheckSquare,
    Clock,
    GripVertical,
    KanbanSquare,
    Link2,
    List,
    MessageSquare,
    Pencil,
    Plus,
    Settings2,
    Trash,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { DeleteDialog } from '@/components/delete-dialog';
import { Button } from '@/components/ui/button';
import { jsonHeaders } from '@/lib/csrf';
import type { Milestone } from '@/types/milestone';
import type { ProjectStatus } from '@/types/project-status';
import type { Task, TaskStatus } from '@/types/task';
import type { TeamMember } from '@/types/team';
import type { Project } from '@/types/project';

import TaskDetailDialog from './task-detail-dialog';
import TaskFormDialog from './task-form-dialog';
import TimeEntryDialog from './time-entry-dialog';
import StatusManagerDialog from './status-manager-dialog';

const fallbackColumns: { key: TaskStatus; label: string; color: string }[] = [
    { key: 'todo', label: 'To Do', color: '#6b7280' },
    { key: 'in_progress', label: 'In Progress', color: '#3b82f6' },
    { key: 'in_review', label: 'In Review', color: '#eab308' },
    { key: 'done', label: 'Done', color: '#22c55e' },
];

const priorityConfig: Record<string, { label: string; className: string }> = {
    low: { label: 'Low', className: 'bg-gray-50 text-gray-600 ring-gray-500/10' },
    medium: { label: 'Med', className: 'bg-blue-50 text-blue-700 ring-blue-700/10' },
    high: { label: 'High', className: 'bg-orange-50 text-orange-700 ring-orange-600/20' },
    urgent: { label: 'Urgent', className: 'bg-red-50 text-red-700 ring-red-600/10' },
};

const statusConfig: Record<string, { label: string; className: string }> = {
    todo: { label: 'To Do', className: 'bg-gray-50 text-gray-600 ring-gray-500/10' },
    in_progress: { label: 'In Progress', className: 'bg-blue-50 text-blue-700 ring-blue-700/10' },
    in_review: { label: 'In Review', className: 'bg-yellow-50 text-yellow-700 ring-yellow-600/20' },
    done: { label: 'Done', className: 'bg-green-50 text-green-700 ring-green-600/20' },
};

function formatDate(date: string | null): string {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function totalTrackedMinutes(task: Task): number {
    return task.time_entries?.reduce((sum, e) => sum + (e.is_running ? 0 : e.duration_minutes), 0) ?? 0;
}

function formatMinutes(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function subtaskProgress(task: Task): { done: number; total: number } | null {
    const total = task.subtasks?.length ?? 0;
    if (total === 0) return null;
    const done = task.subtasks!.filter((s) => s.is_completed).length;
    return { done, total };
}

function timeVarianceColor(task: Task): string {
    const tracked = totalTrackedMinutes(task);
    const est = task.estimated_hours ? task.estimated_hours * 60 : 0;
    if (est === 0) return '';
    const pct = (tracked / est) * 100;
    if (pct > 100) return 'text-red-600';
    if (pct > 80) return 'text-yellow-600';
    return 'text-green-600';
}

function hasDependencies(task: Task): boolean {
    return (task.blocked_by && task.blocked_by.length > 0) || (task.blocking && task.blocking.length > 0) || false;
}

function isBlocked(task: Task): boolean {
    if (!task.blocked_by || task.blocked_by.length === 0) return false;
    return task.blocked_by.some((dep) => dep.status !== 'done');
}

type Props = {
    project: Project;
    milestones: Milestone[];
    members: TeamMember[];
};

export default function TasksTab({ project, milestones, members }: Props) {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [projectStatuses, setProjectStatuses] = useState<ProjectStatus[]>([]);
    const [view, setView] = useState<'kanban' | 'list'>('kanban');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<Task | null>(null);
    const [deleteId, setDeleteId] = useState<number | null>(null);
    const [timeTask, setTimeTask] = useState<Task | null>(null);
    const [detailTask, setDetailTask] = useState<Task | null>(null);
    const [dragTask, setDragTask] = useState<Task | null>(null);
    const [statusManagerOpen, setStatusManagerOpen] = useState(false);

    const reload = useCallback(async () => {
        const res = await fetch(
            `/backoffice/project/${project.id}/task/fetch?per_page=200&sort=sort_order`,
        );
        const json = await res.json();
        setTasks(json.items ?? []);
    }, [project.id]);

    const loadStatuses = useCallback(async () => {
        const res = await fetch(`/backoffice/project/${project.id}/status/fetch`);
        if (res.ok) {
            const json = await res.json();
            setProjectStatuses(json.data ?? []);
        }
    }, [project.id]);

    useEffect(() => {
        reload();
        loadStatuses();
    }, [reload, loadStatuses]);

    // Use project-level custom statuses if available, fall back to hardcoded
    const columns = projectStatuses.length > 0
        ? projectStatuses.map((s) => ({
            id: s.id,
            key: s.name.toLowerCase().replace(/\s+/g, '_') as TaskStatus,
            label: s.name,
            color: s.color,
            projectStatusId: s.id,
        }))
        : fallbackColumns.map((c) => ({
            id: 0,
            key: c.key,
            label: c.label,
            color: c.color,
            projectStatusId: 0 as number,
        }));

    const useCustomStatuses = projectStatuses.length > 0;

    const tasksByColumn = (col: typeof columns[number]) => {
        if (useCustomStatuses) {
            return tasks.filter((t) => t.project_status_id === col.projectStatusId);
        }
        return tasks.filter((t) => t.status === col.key);
    };

    const onFormSuccess = () => {
        toast.success('Success...');
        reload();
    };

    const openCreate = () => { setEditing(null); setDialogOpen(true); };
    const openEdit = (task: Task) => { setEditing(task); setDialogOpen(true); };

    const onDelete = async (e: { preventDefault: () => void }) => {
        e.preventDefault();
        if (deleteId === null) return;
        const res = await fetch(
            `/backoffice/project/${project.id}/task/${deleteId}`,
            { method: 'DELETE', headers: jsonHeaders() },
        );
        if (res.ok) {
            toast.success('Task deleted.');
            setDeleteId(null);
            reload();
        } else {
            const body = await res.json().catch(() => ({}));
            toast.error(body.message ?? 'Failed to delete task.');
        }
    };

    const updateStatus = async (taskId: number, status: TaskStatus) => {
        const res = await fetch(
            `/backoffice/project/${project.id}/task/${taskId}/status`,
            {
                method: 'PATCH',
                headers: jsonHeaders(),
                body: JSON.stringify({ status }),
            },
        );
        if (res.ok) reload();
    };

    const updateProjectStatus = async (taskId: number, projectStatusId: number) => {
        const res = await fetch(
            `/backoffice/project/${project.id}/task/${taskId}`,
            {
                method: 'PUT',
                headers: jsonHeaders(),
                body: JSON.stringify({
                    ...tasks.find((t) => t.id === taskId),
                    project_status_id: projectStatusId,
                    assignee_ids: tasks.find((t) => t.id === taskId)?.assignees?.map((a) => a.id) ?? [],
                }),
            },
        );
        if (res.ok) reload();
    };

    const handleDragStart = (task: Task) => setDragTask(task);
    const handleDragOver = (e: React.DragEvent) => e.preventDefault();
    const handleDrop = (col: typeof columns[number]) => {
        if (!dragTask) return;
        if (useCustomStatuses) {
            if (dragTask.project_status_id !== col.projectStatusId) {
                updateProjectStatus(dragTask.id, col.projectStatusId);
            }
        } else {
            if (dragTask.status !== col.key) {
                updateStatus(dragTask.id, col.key);
            }
        }
        setDragTask(null);
    };

    const seedStatuses = async () => {
        const res = await fetch(
            `/backoffice/project/${project.id}/status/seed`,
            { method: 'POST', headers: jsonHeaders() },
        );
        if (res.ok) {
            toast.success('Default statuses created.');
            loadStatuses();
        }
    };

    return (
        <>
            <DeleteDialog id={deleteId} onDelete={onDelete} onOpenChange={setDeleteId} />
            <TaskFormDialog
                projectId={project.id}
                task={editing}
                milestones={milestones}
                members={members}
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSuccess={onFormSuccess}
            />
            {timeTask && (
                <TimeEntryDialog
                    projectId={project.id}
                    task={timeTask}
                    open={!!timeTask}
                    onOpenChange={(open) => { if (!open) setTimeTask(null); }}
                />
            )}
            {detailTask && (
                <TaskDetailDialog
                    projectId={project.id}
                    task={detailTask}
                    open={!!detailTask}
                    onOpenChange={(open) => { if (!open) setDetailTask(null); }}
                    onTaskUpdated={reload}
                />
            )}
            {statusManagerOpen && (
                <StatusManagerDialog
                    projectId={project.id}
                    statuses={projectStatuses}
                    open={statusManagerOpen}
                    onOpenChange={setStatusManagerOpen}
                    onSuccess={loadStatuses}
                />
            )}

            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold">Tasks</h2>
                        <p className="text-sm text-muted-foreground">
                            {tasks.length} task{tasks.length !== 1 ? 's' : ''}
                            {' — '}
                            {tasks.filter((t) => t.status === 'done').length} done
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                                if (projectStatuses.length === 0) {
                                    seedStatuses();
                                } else {
                                    setStatusManagerOpen(true);
                                }
                            }}
                            title="Manage statuses"
                        >
                            <Settings2 className="size-4" />
                        </Button>
                        <div className="flex rounded-lg border">
                            <Button
                                variant={view === 'kanban' ? 'secondary' : 'ghost'}
                                size="sm"
                                className="rounded-r-none"
                                onClick={() => setView('kanban')}
                            >
                                <KanbanSquare className="size-4" />
                            </Button>
                            <Button
                                variant={view === 'list' ? 'secondary' : 'ghost'}
                                size="sm"
                                className="rounded-l-none"
                                onClick={() => setView('list')}
                            >
                                <List className="size-4" />
                            </Button>
                        </div>
                        <Button onClick={openCreate}>
                            <Plus className="size-4" />
                            <span className="hidden sm:inline">Add Task</span>
                        </Button>
                    </div>
                </div>

                {tasks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
                        <p className="text-sm text-muted-foreground">
                            No tasks yet. Create one to get started.
                        </p>
                        <Button variant="outline" className="mt-3" onClick={openCreate}>
                            <Plus className="size-4" />
                            Add First Task
                        </Button>
                    </div>
                ) : view === 'kanban' ? (
                    /* Kanban View */
                    <div
                        className="grid gap-4"
                        style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}
                    >
                        {columns.map((col) => (
                            <div
                                key={col.id || col.key}
                                className="flex flex-col rounded-lg border bg-muted/30"
                                style={{ borderTopWidth: '2px', borderTopColor: col.color }}
                                onDragOver={handleDragOver}
                                onDrop={() => handleDrop(col)}
                            >
                                <div className="flex items-center justify-between px-3 py-2">
                                    <h3 className="text-sm font-medium">{col.label}</h3>
                                    <span className="text-xs text-muted-foreground">
                                        {tasksByColumn(col).length}
                                    </span>
                                </div>
                                <div className="flex flex-1 flex-col gap-1.5 p-1.5">
                                    {tasksByColumn(col).map((task) => (
                                        <TaskCard
                                            key={task.id}
                                            task={task}
                                            onDragStart={() => handleDragStart(task)}
                                            onClick={() => setDetailTask(task)}
                                            onEdit={openEdit}
                                            onDelete={setDeleteId}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    /* List View */
                    <div className="space-y-1">
                        {tasks.map((task) => (
                            <TaskListRow
                                key={task.id}
                                task={task}
                                onClick={() => setDetailTask(task)}
                                onEdit={openEdit}
                                onDelete={setDeleteId}
                                useCustomStatuses={useCustomStatuses}
                            />
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

function TaskCard({
    task,
    onDragStart,
    onClick,
    onEdit,
    onDelete,
}: {
    task: Task;
    onDragStart: () => void;
    onClick: () => void;
    onEdit: (task: Task) => void;
    onDelete: (id: number) => void;
}) {
    const pCfg = priorityConfig[task.priority] ?? priorityConfig.medium;
    const tracked = totalTrackedMinutes(task);
    const sp = subtaskProgress(task);
    const commentCount = task.comments?.length ?? 0;
    const varColor = timeVarianceColor(task);
    const blocked = isBlocked(task);
    const deps = hasDependencies(task);

    return (
        <div
            draggable
            onDragStart={onDragStart}
            onClick={onClick}
            className={`group cursor-grab rounded-md border bg-card p-2.5 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing ${
                blocked ? 'border-red-300 bg-red-50/30' : ''
            }`}
        >
            <div className="flex items-start justify-between gap-1">
                <span className="text-sm font-medium leading-snug">{task.name}</span>
                <GripVertical className="size-3.5 shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100" />
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1">
                <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-xs ring-1 ring-inset ${pCfg.className}`}>
                    {pCfg.label}
                </span>
                {task.milestone && (
                    <span className="inline-flex items-center rounded-full bg-violet-50 px-1.5 py-0.5 text-xs text-violet-700 ring-1 ring-inset ring-violet-700/10">
                        {task.milestone.name}
                    </span>
                )}
                {blocked && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-red-50 px-1.5 py-0.5 text-xs text-red-700 ring-1 ring-inset ring-red-600/10">
                        <AlertTriangle className="size-2.5" />
                        Blocked
                    </span>
                )}
                {deps && !blocked && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-blue-50 px-1.5 py-0.5 text-xs text-blue-700 ring-1 ring-inset ring-blue-700/10">
                        <Link2 className="size-2.5" />
                        {(task.blocked_by?.length ?? 0) + (task.blocking?.length ?? 0)}
                    </span>
                )}
            </div>

            {sp && (
                <div className="mt-2">
                    <div className="mb-0.5 flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-0.5">
                            <CheckSquare className="size-3" />
                            {sp.done}/{sp.total}
                        </span>
                    </div>
                    <div className="h-1 overflow-hidden rounded-full bg-muted">
                        <div
                            className="h-full rounded-full bg-green-500 transition-all"
                            style={{ width: `${Math.round((sp.done / sp.total) * 100)}%` }}
                        />
                    </div>
                </div>
            )}

            <div className="mt-2 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    {task.due_date && (
                        <span className="flex items-center gap-0.5">
                            <Calendar className="size-3" />
                            {formatDate(task.due_date)}
                        </span>
                    )}
                    {tracked > 0 && (
                        <span className={`flex items-center gap-0.5 ${varColor}`}>
                            <Clock className="size-3" />
                            {formatMinutes(tracked)}
                            {task.estimated_hours ? `/${task.estimated_hours}h` : ''}
                        </span>
                    )}
                    {commentCount > 0 && (
                        <span className="flex items-center gap-0.5">
                            <MessageSquare className="size-3" />
                            {commentCount}
                        </span>
                    )}
                </div>
                {task.assignees && task.assignees.length > 0 && (
                    <div className="flex -space-x-1.5">
                        {task.assignees.slice(0, 3).map((a) => (
                            <span
                                key={a.id}
                                title={a.name}
                                className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-medium text-primary ring-1 ring-background"
                            >
                                {a.name.charAt(0).toUpperCase()}
                            </span>
                        ))}
                        {task.assignees.length > 3 && (
                            <span className="flex size-5 items-center justify-center rounded-full bg-muted text-[10px] font-medium text-muted-foreground ring-1 ring-background">
                                +{task.assignees.length - 3}
                            </span>
                        )}
                    </div>
                )}
            </div>

            <div className="mt-1.5 flex gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                <Button variant="ghost" size="icon" className="size-6" onClick={(e) => { e.stopPropagation(); onEdit(task); }}>
                    <Pencil className="size-3" />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-6 text-destructive hover:text-destructive"
                    onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
                >
                    <Trash className="size-3" />
                </Button>
            </div>
        </div>
    );
}

function TaskListRow({
    task,
    onClick,
    onEdit,
    onDelete,
    useCustomStatuses,
}: {
    task: Task;
    onClick: () => void;
    onEdit: (task: Task) => void;
    onDelete: (id: number) => void;
    useCustomStatuses: boolean;
}) {
    const sCfg = statusConfig[task.status] ?? statusConfig.todo;
    const pCfg = priorityConfig[task.priority] ?? priorityConfig.medium;
    const tracked = totalTrackedMinutes(task);
    const sp = subtaskProgress(task);
    const commentCount = task.comments?.length ?? 0;
    const varColor = timeVarianceColor(task);
    const blocked = isBlocked(task);

    const statusLabel = useCustomStatuses && task.project_status
        ? task.project_status.name
        : sCfg.label;

    const statusStyle = useCustomStatuses && task.project_status
        ? { backgroundColor: `${task.project_status.color}15`, color: task.project_status.color, borderColor: `${task.project_status.color}30` }
        : undefined;

    return (
        <div
            onClick={onClick}
            className={`flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-sm transition-colors hover:bg-accent/50 ${
                blocked ? 'border-red-200 bg-red-50/30' : ''
            }`}
        >
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">{task.name}</span>
                    {useCustomStatuses && task.project_status ? (
                        <span
                            className="inline-flex items-center rounded-full border px-1.5 py-0.5 text-xs font-medium"
                            style={statusStyle}
                        >
                            {statusLabel}
                        </span>
                    ) : (
                        <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${sCfg.className}`}>
                            {statusLabel}
                        </span>
                    )}
                    <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${pCfg.className}`}>
                        {pCfg.label}
                    </span>
                    {task.milestone && (
                        <span className="hidden items-center rounded-full bg-violet-50 px-1.5 py-0.5 text-xs text-violet-700 ring-1 ring-inset ring-violet-700/10 sm:inline-flex">
                            {task.milestone.name}
                        </span>
                    )}
                    {blocked && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-red-50 px-1.5 py-0.5 text-xs text-red-700 ring-1 ring-inset ring-red-600/10">
                            <AlertTriangle className="size-2.5" />
                            Blocked
                        </span>
                    )}
                </div>
                <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                    {task.due_date && (
                        <span className="flex items-center gap-0.5">
                            <Calendar className="size-3" />
                            {formatDate(task.due_date)}
                        </span>
                    )}
                    {tracked > 0 && (
                        <span className={`flex items-center gap-0.5 ${varColor}`}>
                            <Clock className="size-3" />
                            {formatMinutes(tracked)}
                            {task.estimated_hours && ` / ${task.estimated_hours}h`}
                        </span>
                    )}
                    {sp && (
                        <span className="flex items-center gap-0.5">
                            <CheckSquare className="size-3" />
                            {sp.done}/{sp.total}
                        </span>
                    )}
                    {commentCount > 0 && (
                        <span className="flex items-center gap-0.5">
                            <MessageSquare className="size-3" />
                            {commentCount}
                        </span>
                    )}
                    {task.assignees && task.assignees.length > 0 && (
                        <span>{task.assignees.map((a) => a.name).join(', ')}</span>
                    )}
                </div>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
                <Button variant="ghost" size="icon" className="size-7" onClick={(e) => { e.stopPropagation(); onEdit(task); }}>
                    <Pencil className="size-3.5" />
                </Button>
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 text-destructive hover:text-destructive"
                    onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
                >
                    <Trash className="size-3.5" />
                </Button>
            </div>
        </div>
    );
}
