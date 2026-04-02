import { Calendar, CheckCircle2, RotateCcw } from 'lucide-react';
import { useMemo } from 'react';

import type { Milestone } from '@/types/milestone';
import type { Project } from '@/types/project';

const statusColors: Record<string, { bar: string; text: string }> = {
    pending: { bar: 'bg-gray-300', text: 'text-gray-600' },
    in_progress: { bar: 'bg-blue-500', text: 'text-blue-700' },
    in_review: { bar: 'bg-purple-500', text: 'text-purple-700' },
    approved: { bar: 'bg-green-500', text: 'text-green-700' },
    revision_requested: { bar: 'bg-orange-500', text: 'text-orange-700' },
    completed: { bar: 'bg-green-600', text: 'text-green-700' },
};

function formatDate(date: string | null): string {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function formatFullDate(date: string | null): string {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function daysBetween(a: string, b: string): number {
    return Math.ceil((new Date(b).getTime() - new Date(a).getTime()) / (1000 * 60 * 60 * 24));
}

type Props = {
    project: Project;
};

export default function TimelineTab({ project }: Props) {
    const milestones = project.milestones ?? [];

    const { timelineStart, timelineEnd, totalDays, monthMarkers, milestonesWithDates } = useMemo(() => {
        const withDates = milestones.filter((m) => m.start_date || m.due_date);

        if (withDates.length === 0) {
            return { timelineStart: '', timelineEnd: '', totalDays: 0, monthMarkers: [], milestonesWithDates: [] };
        }

        const allDates: string[] = [];
        if (project.start_date) allDates.push(project.start_date);
        if (project.due_date) allDates.push(project.due_date);
        withDates.forEach((m) => {
            if (m.start_date) allDates.push(m.start_date);
            if (m.due_date) allDates.push(m.due_date);
        });

        allDates.sort();
        const start = allDates[0];
        const end = allDates[allDates.length - 1];

        // Add padding: 7 days before and after
        const startDate = new Date(start);
        startDate.setDate(startDate.getDate() - 7);
        const endDate = new Date(end);
        endDate.setDate(endDate.getDate() + 7);

        const startStr = startDate.toISOString().split('T')[0];
        const endStr = endDate.toISOString().split('T')[0];
        const days = daysBetween(startStr, endStr);

        // Generate month markers
        const markers: { label: string; offset: number }[] = [];
        const cursor = new Date(startDate);
        cursor.setDate(1);
        if (cursor < startDate) cursor.setMonth(cursor.getMonth() + 1);

        while (cursor <= endDate) {
            const cursorStr = cursor.toISOString().split('T')[0];
            const offset = daysBetween(startStr, cursorStr);
            markers.push({
                label: cursor.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' }),
                offset,
            });
            cursor.setMonth(cursor.getMonth() + 1);
        }

        return {
            timelineStart: startStr,
            timelineEnd: endStr,
            totalDays: days,
            monthMarkers: markers,
            milestonesWithDates: withDates,
        };
    }, [milestones, project.start_date, project.due_date]);

    const noDateMilestones = milestones.filter((m) => !m.start_date && !m.due_date);

    if (milestones.length === 0) {
        return (
            <div className="flex flex-col gap-4">
                <div>
                    <h2 className="text-lg font-semibold">Project Timeline</h2>
                    <p className="text-sm text-muted-foreground">Visual timeline of milestones and deadlines</p>
                </div>
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
                    <Calendar className="mb-2 size-8 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                        No milestones yet. Create milestones with start and due dates to see the timeline.
                    </p>
                </div>
            </div>
        );
    }

    if (milestonesWithDates.length === 0) {
        return (
            <div className="flex flex-col gap-4">
                <div>
                    <h2 className="text-lg font-semibold">Project Timeline</h2>
                    <p className="text-sm text-muted-foreground">Visual timeline of milestones and deadlines</p>
                </div>
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
                    <Calendar className="mb-2 size-8 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                        Milestones exist but have no dates assigned. Add start/due dates to see the timeline.
                    </p>
                </div>
            </div>
        );
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const todayOffset = totalDays > 0 ? (daysBetween(timelineStart, todayStr) / totalDays) * 100 : 0;
    const showToday = todayOffset >= 0 && todayOffset <= 100;

    return (
        <div className="flex flex-col gap-4">
            <div>
                <h2 className="text-lg font-semibold">Project Timeline</h2>
                <p className="text-sm text-muted-foreground">
                    {formatFullDate(project.start_date)} — {formatFullDate(project.due_date)}
                </p>
            </div>

            <div className="rounded-xl border border-border bg-card shadow-sm">
                {/* Month header */}
                <div className="relative h-8 border-b border-border bg-muted/30">
                    {monthMarkers.map((marker, i) => {
                        const pct = totalDays > 0 ? (marker.offset / totalDays) * 100 : 0;
                        if (pct < 0 || pct > 100) return null;
                        return (
                            <div
                                key={i}
                                className="absolute top-0 h-full border-l border-border"
                                style={{ left: `${pct}%` }}
                            >
                                <span className="absolute left-1 top-1.5 text-[10px] font-medium text-muted-foreground">
                                    {marker.label}
                                </span>
                            </div>
                        );
                    })}
                </div>

                {/* Milestone rows */}
                <div className="relative">
                    {/* Today marker */}
                    {showToday && (
                        <div
                            className="absolute top-0 z-10 h-full w-px bg-red-400"
                            style={{ left: `${todayOffset}%` }}
                        >
                            <span className="absolute -left-3 -top-0.5 rounded bg-red-500 px-1 py-px text-[9px] font-bold text-white">
                                Today
                            </span>
                        </div>
                    )}

                    {milestonesWithDates.map((milestone) => {
                        const mStart = milestone.start_date ?? milestone.due_date!;
                        const mEnd = milestone.due_date ?? milestone.start_date!;
                        const colors = statusColors[milestone.status] ?? statusColors.pending;

                        const leftPct = totalDays > 0 ? (daysBetween(timelineStart, mStart) / totalDays) * 100 : 0;
                        const widthPct = totalDays > 0 ? Math.max((daysBetween(mStart, mEnd) / totalDays) * 100, 0.5) : 1;

                        return (
                            <div
                                key={milestone.id}
                                className="group relative flex items-center border-b border-border last:border-b-0"
                                style={{ height: '48px' }}
                            >
                                {/* Milestone bar */}
                                <div
                                    className={`absolute flex h-7 items-center rounded ${colors.bar} px-2 shadow-sm transition-opacity`}
                                    style={{
                                        left: `${Math.max(leftPct, 0)}%`,
                                        width: `${Math.min(widthPct, 100 - Math.max(leftPct, 0))}%`,
                                        minWidth: '4px',
                                    }}
                                    title={`${milestone.name}\n${formatDate(mStart)} — ${formatDate(mEnd)}\nStatus: ${milestone.status.replace('_', ' ')}`}
                                >
                                    <span className="truncate text-xs font-medium text-white">
                                        {milestone.name}
                                    </span>
                                </div>

                                {/* Label on the side for narrow bars */}
                                {widthPct < 8 && (
                                    <span
                                        className="absolute text-xs font-medium text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                                        style={{ left: `${Math.max(leftPct, 0) + widthPct + 0.5}%` }}
                                    >
                                        {milestone.name}
                                    </span>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-3">
                {milestonesWithDates.map((m) => {
                    const colors = statusColors[m.status] ?? statusColors.pending;
                    return (
                        <div key={m.id} className="flex items-center gap-1.5 text-xs">
                            <div className={`size-2.5 rounded-sm ${colors.bar}`} />
                            <span className="font-medium">{m.name}</span>
                            <span className="text-muted-foreground">
                                {formatDate(m.start_date)} — {formatDate(m.due_date)}
                            </span>
                            {m.status === 'completed' && <CheckCircle2 className="size-3 text-green-600" />}
                            {(m as any).revision_count > 0 && (
                                <span className="flex items-center gap-0.5 text-orange-600">
                                    <RotateCcw className="size-3" />
                                    {(m as any).revision_count}
                                </span>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Milestones without dates */}
            {noDateMilestones.length > 0 && (
                <div className="rounded-lg border border-dashed border-border p-3">
                    <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                        Not shown (no dates assigned):
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {noDateMilestones.map((m) => (
                            <span
                                key={m.id}
                                className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground"
                            >
                                {m.name}
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
