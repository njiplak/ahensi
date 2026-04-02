import {
    Clock,
    LoaderCircle,
    Pencil,
    Play,
    Square,
    Trash,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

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
import type { Task } from '@/types/task';
import type { TimeEntry } from '@/types/time-entry';

function formatDuration(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

type ManualFormData = {
    description: string;
    duration_hours: string;
    duration_minutes: string;
    is_billable: string;
    date: string;
};

const emptyManualForm: ManualFormData = {
    description: '',
    duration_hours: '0',
    duration_minutes: '30',
    is_billable: 'true',
    date: new Date().toISOString().split('T')[0],
};

type Props = {
    projectId: number;
    task: Task;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

export default function TimeEntryDialog({
    projectId,
    task,
    open,
    onOpenChange,
}: Props) {
    const [entries, setEntries] = useState<TimeEntry[]>([]);
    const [loading, setLoading] = useState(false);
    const [timerLoading, setTimerLoading] = useState(false);
    const [showManualForm, setShowManualForm] = useState(false);
    const [manualData, setManualData] = useState<ManualFormData>(emptyManualForm);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    const runningEntry = entries.find((e) => e.is_running);

    const reload = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(
                `/backoffice/project/${projectId}/task/${task.id}/time-entry/fetch?per_page=100&sort=-created_at`,
            );
            const json = await res.json();
            setEntries(json.items ?? []);
        } finally {
            setLoading(false);
        }
    }, [projectId, task.id]);

    useEffect(() => {
        if (open) {
            reload();
            setShowManualForm(false);
            setManualData(emptyManualForm);
            setErrors({});
        }
    }, [open, reload]);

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
                reload();
            } else {
                const body = await res.json().catch(() => ({}));
                toast.error(body.message ?? 'Failed to toggle timer.');
            }
        } finally {
            setTimerLoading(false);
        }
    };

    const submitManual = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        const totalMinutes =
            parseInt(manualData.duration_hours || '0') * 60 +
            parseInt(manualData.duration_minutes || '0');

        if (totalMinutes < 1) {
            setErrors({ duration_minutes: 'Duration must be at least 1 minute.' });
            setProcessing(false);
            return;
        }

        try {
            const res = await fetch(
                `/backoffice/project/${projectId}/task/${task.id}/time-entry`,
                {
                    method: 'POST',
                    headers: jsonHeaders(),
                    body: JSON.stringify({
                        description: manualData.description || null,
                        duration_minutes: totalMinutes,
                        is_billable: manualData.is_billable === 'true',
                        date: manualData.date,
                    }),
                },
            );

            if (!res.ok) {
                const body = await res.json().catch(() => ({}));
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
                            `Request failed (${res.status})`,
                    });
                }
                return;
            }

            toast.success('Time entry added.');
            setShowManualForm(false);
            setManualData(emptyManualForm);
            reload();
        } finally {
            setProcessing(false);
        }
    };

    const deleteEntry = async (id: number) => {
        const res = await fetch(
            `/backoffice/project/${projectId}/task/${task.id}/time-entry/${id}`,
            { method: 'DELETE', headers: jsonHeaders() },
        );
        if (res.ok) {
            toast.success('Time entry deleted.');
            reload();
        } else {
            toast.error('Failed to delete.');
        }
    };

    const totalMinutes = entries
        .filter((e) => !e.is_running)
        .reduce((sum, e) => sum + e.duration_minutes, 0);

    const billableMinutes = entries
        .filter((e) => !e.is_running && e.is_billable)
        .reduce((sum, e) => sum + e.duration_minutes, 0);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Clock className="size-4" />
                        Time Tracking — {task.name}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    {/* Summary */}
                    <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                        <div className="text-sm">
                            <span className="text-muted-foreground">Total: </span>
                            <span className="font-medium">
                                {formatDuration(totalMinutes)}
                            </span>
                        </div>
                        <div className="text-sm">
                            <span className="text-muted-foreground">
                                Billable:{' '}
                            </span>
                            <span className="font-medium">
                                {formatDuration(billableMinutes)}
                            </span>
                        </div>
                    </div>

                    {/* Timer button */}
                    <div className="flex gap-2">
                        <Button
                            onClick={toggleTimer}
                            disabled={timerLoading}
                            variant={runningEntry ? 'destructive' : 'default'}
                            className="flex-1"
                        >
                            {timerLoading ? (
                                <LoaderCircle className="size-4 animate-spin" />
                            ) : runningEntry ? (
                                <Square className="size-4" />
                            ) : (
                                <Play className="size-4" />
                            )}
                            {runningEntry ? 'Stop Timer' : 'Start Timer'}
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => setShowManualForm(!showManualForm)}
                        >
                            <Pencil className="size-4" />
                            Manual
                        </Button>
                    </div>

                    {/* Manual entry form */}
                    {showManualForm && (
                        <form
                            onSubmit={submitManual}
                            className="space-y-3 rounded-lg border p-3"
                        >
                            {errors._general && (
                                <p className="text-sm text-destructive">
                                    {errors._general}
                                </p>
                            )}
                            <div className="flex flex-col gap-1.5">
                                <Label>Description</Label>
                                <Textarea
                                    rows={2}
                                    value={manualData.description}
                                    onChange={(e) =>
                                        setManualData((p) => ({
                                            ...p,
                                            description: e.target.value,
                                        }))
                                    }
                                    placeholder="What did you work on?"
                                />
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <div className="flex flex-col gap-1.5">
                                    <Label>Hours</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        value={manualData.duration_hours}
                                        onChange={(e) =>
                                            setManualData((p) => ({
                                                ...p,
                                                duration_hours: e.target.value,
                                            }))
                                        }
                                    />
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <Label>Minutes</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        max="59"
                                        value={manualData.duration_minutes}
                                        onChange={(e) =>
                                            setManualData((p) => ({
                                                ...p,
                                                duration_minutes:
                                                    e.target.value,
                                            }))
                                        }
                                    />
                                    <InputError
                                        message={errors.duration_minutes}
                                    />
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <Label>Date</Label>
                                    <Input
                                        type="date"
                                        value={manualData.date}
                                        onChange={(e) =>
                                            setManualData((p) => ({
                                                ...p,
                                                date: e.target.value,
                                            }))
                                        }
                                    />
                                    <InputError message={errors.date} />
                                </div>
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label>Billable</Label>
                                <Select
                                    value={manualData.is_billable}
                                    onValueChange={(v) =>
                                        setManualData((p) => ({
                                            ...p,
                                            is_billable: v,
                                        }))
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="true">
                                            Billable
                                        </SelectItem>
                                        <SelectItem value="false">
                                            Non-billable
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button
                                type="submit"
                                size="sm"
                                disabled={processing}
                            >
                                {processing && (
                                    <LoaderCircle className="size-4 animate-spin" />
                                )}
                                Add Entry
                            </Button>
                        </form>
                    )}

                    {/* Entries list */}
                    <div className="max-h-60 space-y-1 overflow-y-auto">
                        {loading ? (
                            <p className="py-4 text-center text-sm text-muted-foreground">
                                Loading...
                            </p>
                        ) : entries.length === 0 ? (
                            <p className="py-4 text-center text-sm text-muted-foreground">
                                No time entries yet.
                            </p>
                        ) : (
                            entries.map((entry) => (
                                <div
                                    key={entry.id}
                                    className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
                                >
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium">
                                                {entry.is_running
                                                    ? 'Running...'
                                                    : formatDuration(
                                                          entry.duration_minutes,
                                                      )}
                                            </span>
                                            <span
                                                className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-xs ring-1 ring-inset ${
                                                    entry.is_billable
                                                        ? 'bg-green-50 text-green-700 ring-green-600/20'
                                                        : 'bg-gray-50 text-gray-600 ring-gray-500/10'
                                                }`}
                                            >
                                                {entry.is_billable
                                                    ? 'Billable'
                                                    : 'Non-billable'}
                                            </span>
                                        </div>
                                        {entry.description && (
                                            <p className="mt-0.5 truncate text-muted-foreground">
                                                {entry.description}
                                            </p>
                                        )}
                                        <p className="mt-0.5 text-xs text-muted-foreground">
                                            {entry.user?.name} — {entry.date}
                                        </p>
                                    </div>
                                    {!entry.is_running && (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-7 shrink-0 text-destructive hover:text-destructive"
                                            onClick={() =>
                                                deleteEntry(entry.id)
                                            }
                                        >
                                            <Trash className="size-3.5" />
                                        </Button>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
