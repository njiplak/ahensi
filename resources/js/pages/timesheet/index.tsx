import { Clock, Trash } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { jsonHeaders } from '@/lib/csrf';
import type { TimeEntry } from '@/types/time-entry';

function formatDuration(minutes: number): string {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatDate(date: string): string {
    return new Date(date).toLocaleDateString('en-GB', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

type PaginatedResponse = {
    items: TimeEntry[];
    current_page: number;
    next_page: number | null;
    prev_page: number | null;
    total_page: number;
    per_page: number;
};

export default function TimesheetIndex() {
    const [data, setData] = useState<PaginatedResponse | null>(null);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);

    const reload = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(
                `/backoffice/timesheet/fetch?per_page=25&page=${page}&sort=-date`,
            );
            const json = await res.json();
            setData(json);
        } finally {
            setLoading(false);
        }
    }, [page]);

    useEffect(() => {
        reload();
    }, [reload]);

    const entries = data?.items ?? [];

    const totalMinutes = entries.reduce((sum, e) => sum + e.duration_minutes, 0);
    const billableMinutes = entries
        .filter((e) => e.is_billable)
        .reduce((sum, e) => sum + e.duration_minutes, 0);

    // Group entries by date
    const grouped = entries.reduce(
        (acc, entry) => {
            const key = entry.date;
            if (!acc[key]) acc[key] = [];
            acc[key].push(entry);
            return acc;
        },
        {} as Record<string, TimeEntry[]>,
    );

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-semibold">My Timesheet</h1>
                    <p className="text-sm text-muted-foreground">
                        Track your logged hours across all projects
                    </p>
                </div>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                    <p className="text-sm text-muted-foreground">
                        Total (this page)
                    </p>
                    <p className="mt-1 text-lg font-semibold">
                        {formatDuration(totalMinutes)}
                    </p>
                </div>
                <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                    <p className="text-sm text-muted-foreground">Billable</p>
                    <p className="mt-1 text-lg font-semibold text-green-600">
                        {formatDuration(billableMinutes)}
                    </p>
                </div>
                <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                    <p className="text-sm text-muted-foreground">
                        Non-billable
                    </p>
                    <p className="mt-1 text-lg font-semibold text-gray-500">
                        {formatDuration(totalMinutes - billableMinutes)}
                    </p>
                </div>
            </div>

            {/* Entries grouped by date */}
            {loading ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                    Loading...
                </div>
            ) : entries.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
                    <Clock className="mb-2 size-8 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                        No time entries yet. Start tracking time from a project
                        task.
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {Object.entries(grouped).map(([date, dayEntries]) => {
                        const dayTotal = dayEntries.reduce(
                            (sum, e) => sum + e.duration_minutes,
                            0,
                        );
                        return (
                            <div key={date}>
                                <div className="mb-2 flex items-center justify-between">
                                    <h3 className="text-sm font-medium">
                                        {formatDate(date)}
                                    </h3>
                                    <span className="text-sm text-muted-foreground">
                                        {formatDuration(dayTotal)}
                                    </span>
                                </div>
                                <div className="space-y-1">
                                    {dayEntries.map((entry) => (
                                        <div
                                            key={entry.id}
                                            className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 shadow-sm"
                                        >
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-medium">
                                                        {entry.task?.name ??
                                                            'Unknown task'}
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
                                                <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                                                    <span>
                                                        {entry.project?.name ??
                                                            'Unknown project'}
                                                    </span>
                                                    {entry.description && (
                                                        <>
                                                            <span>—</span>
                                                            <span className="truncate">
                                                                {
                                                                    entry.description
                                                                }
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                            <span className="shrink-0 text-sm font-medium">
                                                {entry.is_running
                                                    ? 'Running...'
                                                    : formatDuration(
                                                          entry.duration_minutes,
                                                      )}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Pagination */}
            {data && data.total_page > 1 && (
                <div className="flex items-center justify-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!data.prev_page}
                        onClick={() => setPage(data.prev_page!)}
                    >
                        Previous
                    </Button>
                    <span className="text-sm text-muted-foreground">
                        Page {data.current_page} of {data.total_page}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!data.next_page}
                        onClick={() => setPage(data.next_page!)}
                    >
                        Next
                    </Button>
                </div>
            )}
        </div>
    );
}

TimesheetIndex.layout = (page: React.ReactNode) => (
    <AppLayout>{page}</AppLayout>
);
