import {
    CheckSquare,
    Clock,
    LoaderCircle,
    MessageSquare,
    Pencil,
    Plus,
    Send,
    Square,
    Trash,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { jsonHeaders } from '@/lib/csrf';
import type { Subtask } from '@/types/subtask';
import type { Task } from '@/types/task';
import type { TaskComment } from '@/types/task-comment';
import type { TimeEntry } from '@/types/time-entry';

function formatDuration(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function timeAgo(dateStr: string): string {
    const seconds = Math.floor(
        (Date.now() - new Date(dateStr).getTime()) / 1000,
    );
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
}

type Props = {
    projectId: number;
    task: Task;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onTaskUpdated: () => void;
};

export default function TaskDetailDialog({
    projectId,
    task,
    open,
    onOpenChange,
    onTaskUpdated,
}: Props) {
    const [comments, setComments] = useState<TaskComment[]>([]);
    const [subtasks, setSubtasks] = useState<Subtask[]>([]);
    const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
    const [newComment, setNewComment] = useState('');
    const [newSubtask, setNewSubtask] = useState('');
    const [commentLoading, setCommentLoading] = useState(false);
    const [timerLoading, setTimerLoading] = useState(false);
    const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
    const [editingCommentBody, setEditingCommentBody] = useState('');
    const commentsEndRef = useRef<HTMLDivElement>(null);

    const loadComments = useCallback(async () => {
        const res = await fetch(
            `/backoffice/project/${projectId}/task/${task.id}/comment/fetch`,
        );
        const json = await res.json();
        setComments(json.items ?? []);
    }, [projectId, task.id]);

    const loadSubtasks = useCallback(async () => {
        const res = await fetch(
            `/backoffice/project/${projectId}/task/${task.id}/subtask/fetch`,
        );
        const json = await res.json();
        setSubtasks(json.items ?? []);
    }, [projectId, task.id]);

    const loadTimeEntries = useCallback(async () => {
        const res = await fetch(
            `/backoffice/project/${projectId}/task/${task.id}/time-entry/fetch?per_page=100&sort=-created_at`,
        );
        const json = await res.json();
        setTimeEntries(json.items ?? []);
    }, [projectId, task.id]);

    useEffect(() => {
        if (open) {
            loadComments();
            loadSubtasks();
            loadTimeEntries();
        }
    }, [open, loadComments, loadSubtasks, loadTimeEntries]);

    // --- Comments ---
    const submitComment = async () => {
        if (!newComment.trim()) return;
        setCommentLoading(true);
        try {
            const res = await fetch(
                `/backoffice/project/${projectId}/task/${task.id}/comment`,
                {
                    method: 'POST',
                    headers: jsonHeaders(),
                    body: JSON.stringify({ body: newComment }),
                },
            );
            if (res.ok) {
                setNewComment('');
                loadComments();
            } else {
                const body = await res.json().catch(() => ({}));
                toast.error(body.message ?? 'Failed to add comment.');
            }
        } finally {
            setCommentLoading(false);
        }
    };

    const updateComment = async (id: number) => {
        if (!editingCommentBody.trim()) return;
        const res = await fetch(
            `/backoffice/project/${projectId}/task/${task.id}/comment/${id}`,
            {
                method: 'PUT',
                headers: jsonHeaders(),
                body: JSON.stringify({ body: editingCommentBody }),
            },
        );
        if (res.ok) {
            setEditingCommentId(null);
            loadComments();
        }
    };

    const deleteComment = async (id: number) => {
        const res = await fetch(
            `/backoffice/project/${projectId}/task/${task.id}/comment/${id}`,
            { method: 'DELETE', headers: jsonHeaders() },
        );
        if (res.ok) {
            loadComments();
        }
    };

    // --- Subtasks ---
    const addSubtask = async () => {
        if (!newSubtask.trim()) return;
        const res = await fetch(
            `/backoffice/project/${projectId}/task/${task.id}/subtask`,
            {
                method: 'POST',
                headers: jsonHeaders(),
                body: JSON.stringify({ name: newSubtask }),
            },
        );
        if (res.ok) {
            setNewSubtask('');
            loadSubtasks();
            onTaskUpdated();
        }
    };

    const toggleSubtask = async (id: number) => {
        const res = await fetch(
            `/backoffice/project/${projectId}/task/${task.id}/subtask/${id}/toggle`,
            { method: 'PATCH', headers: jsonHeaders() },
        );
        if (res.ok) {
            loadSubtasks();
            onTaskUpdated();
        }
    };

    const deleteSubtask = async (id: number) => {
        const res = await fetch(
            `/backoffice/project/${projectId}/task/${task.id}/subtask/${id}`,
            { method: 'DELETE', headers: jsonHeaders() },
        );
        if (res.ok) {
            loadSubtasks();
            onTaskUpdated();
        }
    };

    // --- Timer ---
    const runningEntry = timeEntries.find((e) => e.is_running);

    const toggleTimer = async () => {
        setTimerLoading(true);
        try {
            const res = await fetch(
                `/backoffice/project/${projectId}/task/${task.id}/time-entry/timer-toggle`,
                { method: 'POST', headers: jsonHeaders() },
            );
            if (res.ok) {
                toast.success(
                    runningEntry ? 'Timer stopped.' : 'Timer started.',
                );
                loadTimeEntries();
                onTaskUpdated();
            }
        } finally {
            setTimerLoading(false);
        }
    };

    // --- Variance ---
    const trackedMinutes = timeEntries
        .filter((e) => !e.is_running)
        .reduce((sum, e) => sum + e.duration_minutes, 0);
    const estimatedMinutes = task.estimated_hours
        ? task.estimated_hours * 60
        : 0;
    const varianceMinutes = trackedMinutes - estimatedMinutes;
    const variancePercent =
        estimatedMinutes > 0
            ? Math.round((trackedMinutes / estimatedMinutes) * 100)
            : null;
    const progressPercent =
        estimatedMinutes > 0
            ? Math.min(Math.round((trackedMinutes / estimatedMinutes) * 100), 100)
            : 0;

    // --- Subtask progress ---
    const completedSubtasks = subtasks.filter((s) => s.is_completed).length;
    const subtaskPercent =
        subtasks.length > 0
            ? Math.round((completedSubtasks / subtasks.length) * 100)
            : 0;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{task.name}</DialogTitle>
                </DialogHeader>

                <div className="space-y-5">
                    {/* Time Variance Bar */}
                    <div className="rounded-lg border p-3">
                        <div className="mb-2 flex items-center justify-between text-sm">
                            <span className="flex items-center gap-1.5 font-medium">
                                <Clock className="size-3.5" />
                                Time Tracking
                            </span>
                            <span className="text-muted-foreground">
                                {formatDuration(trackedMinutes)}
                                {estimatedMinutes > 0 && (
                                    <>
                                        {' / '}
                                        {formatDuration(estimatedMinutes)} est.
                                    </>
                                )}
                            </span>
                        </div>

                        {estimatedMinutes > 0 && (
                            <>
                                <div className="h-2 overflow-hidden rounded-full bg-muted">
                                    <div
                                        className={`h-full rounded-full transition-all ${
                                            variancePercent !== null &&
                                            variancePercent > 100
                                                ? 'bg-red-500'
                                                : variancePercent !== null &&
                                                    variancePercent > 80
                                                  ? 'bg-yellow-500'
                                                  : 'bg-green-500'
                                        }`}
                                        style={{
                                            width: `${progressPercent}%`,
                                        }}
                                    />
                                </div>
                                <div className="mt-1 flex justify-between text-xs text-muted-foreground">
                                    <span>{variancePercent}% used</span>
                                    {varianceMinutes !== 0 && (
                                        <span
                                            className={
                                                varianceMinutes > 0
                                                    ? 'text-red-600'
                                                    : 'text-green-600'
                                            }
                                        >
                                            {varianceMinutes > 0 ? '+' : ''}
                                            {formatDuration(
                                                Math.abs(varianceMinutes),
                                            )}{' '}
                                            {varianceMinutes > 0
                                                ? 'over'
                                                : 'remaining'}
                                        </span>
                                    )}
                                </div>
                            </>
                        )}

                        <div className="mt-2 flex gap-2">
                            <Button
                                size="sm"
                                variant={
                                    runningEntry ? 'destructive' : 'default'
                                }
                                onClick={toggleTimer}
                                disabled={timerLoading}
                            >
                                {timerLoading ? (
                                    <LoaderCircle className="size-3.5 animate-spin" />
                                ) : runningEntry ? (
                                    <Square className="size-3.5" />
                                ) : (
                                    <Clock className="size-3.5" />
                                )}
                                {runningEntry ? 'Stop' : 'Start Timer'}
                            </Button>
                        </div>
                    </div>

                    {/* Subtasks / Checklist */}
                    <div className="rounded-lg border p-3">
                        <div className="mb-2 flex items-center justify-between text-sm">
                            <span className="flex items-center gap-1.5 font-medium">
                                <CheckSquare className="size-3.5" />
                                Checklist
                            </span>
                            {subtasks.length > 0 && (
                                <span className="text-muted-foreground">
                                    {completedSubtasks}/{subtasks.length} (
                                    {subtaskPercent}%)
                                </span>
                            )}
                        </div>

                        {subtasks.length > 0 && (
                            <>
                                <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-muted">
                                    <div
                                        className="h-full rounded-full bg-green-500 transition-all"
                                        style={{
                                            width: `${subtaskPercent}%`,
                                        }}
                                    />
                                </div>
                                <div className="space-y-1">
                                    {subtasks.map((subtask) => (
                                        <div
                                            key={subtask.id}
                                            className="group flex items-center gap-2 rounded px-1 py-0.5 hover:bg-accent/50"
                                        >
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    toggleSubtask(subtask.id)
                                                }
                                                className="shrink-0"
                                            >
                                                {subtask.is_completed ? (
                                                    <CheckSquare className="size-4 text-green-600" />
                                                ) : (
                                                    <Square className="size-4 text-muted-foreground" />
                                                )}
                                            </button>
                                            <span
                                                className={`flex-1 text-sm ${
                                                    subtask.is_completed
                                                        ? 'text-muted-foreground line-through'
                                                        : ''
                                                }`}
                                            >
                                                {subtask.name}
                                            </span>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="size-6 shrink-0 opacity-0 group-hover:opacity-100"
                                                onClick={() =>
                                                    deleteSubtask(subtask.id)
                                                }
                                            >
                                                <X className="size-3 text-destructive" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </>
                        )}

                        <div className="mt-2 flex gap-2">
                            <Input
                                placeholder="Add a checklist item..."
                                value={newSubtask}
                                onChange={(e) => setNewSubtask(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        addSubtask();
                                    }
                                }}
                                className="h-8 text-sm"
                            />
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={addSubtask}
                                disabled={!newSubtask.trim()}
                            >
                                <Plus className="size-3.5" />
                            </Button>
                        </div>
                    </div>

                    {/* Comments */}
                    <div className="rounded-lg border p-3">
                        <div className="mb-2 flex items-center gap-1.5 text-sm font-medium">
                            <MessageSquare className="size-3.5" />
                            Comments
                            {comments.length > 0 && (
                                <span className="text-muted-foreground">
                                    ({comments.length})
                                </span>
                            )}
                        </div>

                        <div className="max-h-60 space-y-3 overflow-y-auto">
                            {comments.length === 0 ? (
                                <p className="py-2 text-center text-xs text-muted-foreground">
                                    No comments yet.
                                </p>
                            ) : (
                                comments.map((comment) => (
                                    <div
                                        key={comment.id}
                                        className="group flex gap-2"
                                    >
                                        <span
                                            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary"
                                            title={comment.user?.name}
                                        >
                                            {comment.user?.name
                                                ?.charAt(0)
                                                .toUpperCase() ?? '?'}
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-medium">
                                                    {comment.user?.name}
                                                </span>
                                                <span className="text-xs text-muted-foreground">
                                                    {timeAgo(
                                                        comment.created_at,
                                                    )}
                                                </span>
                                                <div className="flex gap-0.5 opacity-0 group-hover:opacity-100">
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-5"
                                                        onClick={() => {
                                                            setEditingCommentId(
                                                                comment.id,
                                                            );
                                                            setEditingCommentBody(
                                                                comment.body,
                                                            );
                                                        }}
                                                    >
                                                        <Pencil className="size-2.5" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-5 text-destructive"
                                                        onClick={() =>
                                                            deleteComment(
                                                                comment.id,
                                                            )
                                                        }
                                                    >
                                                        <Trash className="size-2.5" />
                                                    </Button>
                                                </div>
                                            </div>
                                            {editingCommentId ===
                                            comment.id ? (
                                                <div className="mt-1 flex gap-2">
                                                    <Textarea
                                                        rows={2}
                                                        value={
                                                            editingCommentBody
                                                        }
                                                        onChange={(e) =>
                                                            setEditingCommentBody(
                                                                e.target.value,
                                                            )
                                                        }
                                                        className="text-sm"
                                                    />
                                                    <div className="flex flex-col gap-1">
                                                        <Button
                                                            size="sm"
                                                            onClick={() =>
                                                                updateComment(
                                                                    comment.id,
                                                                )
                                                            }
                                                        >
                                                            Save
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            onClick={() =>
                                                                setEditingCommentId(
                                                                    null,
                                                                )
                                                            }
                                                        >
                                                            Cancel
                                                        </Button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <p className="mt-0.5 text-sm whitespace-pre-wrap">
                                                    {comment.body}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ))
                            )}
                            <div ref={commentsEndRef} />
                        </div>

                        <div className="mt-3 flex gap-2">
                            <Textarea
                                rows={2}
                                placeholder="Write a comment..."
                                value={newComment}
                                onChange={(e) => setNewComment(e.target.value)}
                                onKeyDown={(e) => {
                                    if (
                                        e.key === 'Enter' &&
                                        (e.metaKey || e.ctrlKey)
                                    ) {
                                        e.preventDefault();
                                        submitComment();
                                    }
                                }}
                                className="text-sm"
                            />
                            <Button
                                size="icon"
                                onClick={submitComment}
                                disabled={
                                    commentLoading || !newComment.trim()
                                }
                                className="shrink-0 self-end"
                            >
                                {commentLoading ? (
                                    <LoaderCircle className="size-4 animate-spin" />
                                ) : (
                                    <Send className="size-4" />
                                )}
                            </Button>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            Ctrl+Enter to send
                        </p>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
