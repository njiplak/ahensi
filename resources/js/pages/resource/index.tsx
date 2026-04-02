import { ChevronDown, ChevronRight, Users } from 'lucide-react';
import { Fragment, useCallback, useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import type { ResourceMember } from '@/types/resource';

type Period = 'week' | 'month';

function AllocationBar({ allocated, capacity }: { allocated: number; capacity: number }) {
    if (capacity <= 0) return <span className="text-xs text-muted-foreground">—</span>;
    const pct = Math.round((allocated / capacity) * 100);
    const barWidth = Math.min(pct, 100);
    const barColor =
        pct > 100 ? 'bg-red-500' : pct >= 80 ? 'bg-orange-500' : 'bg-green-500';

    return (
        <div className="flex items-center gap-2">
            <div className="h-1.5 w-16 rounded-full bg-muted">
                <div className={`h-full rounded-full ${barColor}`} style={{ width: `${barWidth}%` }} />
            </div>
            <span className={`text-xs tabular-nums ${pct > 100 ? 'font-medium text-red-600' : ''}`}>
                {pct}%
            </span>
        </div>
    );
}

function StatusBadge({ allocated, capacity }: { allocated: number; capacity: number }) {
    if (capacity <= 0) return null;
    const ratio = allocated / capacity;
    if (ratio > 1) {
        return (
            <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/10">
                Overbooked
            </span>
        );
    }
    if (ratio >= 0.8) {
        return (
            <span className="inline-flex items-center rounded-full bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700 ring-1 ring-inset ring-orange-600/20">
                Near capacity
            </span>
        );
    }
    return (
        <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
            Available
        </span>
    );
}

export default function ResourceIndex() {
    const [members, setMembers] = useState<ResourceMember[]>([]);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState<Period>('week');
    const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());

    const reload = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`/backoffice/resource/fetch?period=${period}`);
            const json = await res.json();
            setMembers(json.data ?? []);
        } finally {
            setLoading(false);
        }
    }, [period]);

    useEffect(() => {
        reload();
    }, [reload]);

    const toggleExpand = (id: number) => {
        setExpandedIds((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    const totalMembers = members.length;
    const overallocated = members.filter(
        (m) => m.total_allocated_hours > m.capacity_hours_per_week,
    ).length;
    const avgUtilization =
        totalMembers > 0
            ? Math.round(members.reduce((sum, m) => sum + m.utilization_percentage, 0) / totalMembers)
            : 0;

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-semibold">Resource Allocation</h1>
                    <p className="text-sm text-muted-foreground">
                        Cross-project view of team capacity and utilization.
                    </p>
                </div>
                <div className="flex items-center gap-1 rounded-lg border bg-muted/50 p-0.5">
                    <Button
                        size="sm"
                        variant={period === 'week' ? 'secondary' : 'ghost'}
                        className="h-7 px-3 text-xs"
                        onClick={() => setPeriod('week')}
                    >
                        This Week
                    </Button>
                    <Button
                        size="sm"
                        variant={period === 'month' ? 'secondary' : 'ghost'}
                        className="h-7 px-3 text-xs"
                        onClick={() => setPeriod('month')}
                    >
                        This Month
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border bg-card p-4 shadow-sm">
                    <p className="text-sm text-muted-foreground">Total Members</p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums">{totalMembers}</p>
                </div>
                <div className="rounded-xl border bg-card p-4 shadow-sm">
                    <p className="text-sm text-muted-foreground">Overallocated</p>
                    <p className={`mt-1 text-2xl font-semibold tabular-nums ${overallocated > 0 ? 'text-red-600' : ''}`}>
                        {overallocated}
                    </p>
                </div>
                <div className="rounded-xl border bg-card p-4 shadow-sm">
                    <p className="text-sm text-muted-foreground">Avg Utilization</p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums">{avgUtilization}%</p>
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
                    Loading resource data...
                </div>
            ) : members.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed py-16 text-muted-foreground">
                    <Users className="size-8" />
                    <p className="text-sm">No active team members found.</p>
                </div>
            ) : (
                <div className="rounded-xl border bg-card shadow-sm">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[30px]" />
                                <TableHead>Name</TableHead>
                                <TableHead>Department</TableHead>
                                <TableHead className="text-right">Capacity</TableHead>
                                <TableHead className="text-right">Allocated</TableHead>
                                <TableHead className="text-right">Actual</TableHead>
                                <TableHead className="text-right">Available</TableHead>
                                <TableHead>Allocation</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {members.map((m) => {
                                const isExpanded = expandedIds.has(m.id);
                                const hasProjects = m.projects.length > 0;

                                return (
                                    <Fragment key={m.id}>
                                        <TableRow
                                            className={hasProjects ? 'cursor-pointer' : ''}
                                            onClick={() => hasProjects && toggleExpand(m.id)}
                                        >
                                            <TableCell className="px-2">
                                                {hasProjects && (
                                                    isExpanded
                                                        ? <ChevronDown className="size-4 text-muted-foreground" />
                                                        : <ChevronRight className="size-4 text-muted-foreground" />
                                                )}
                                            </TableCell>
                                            <TableCell>
                                                <div>
                                                    <div className="font-medium">{m.name}</div>
                                                    {m.job_title && (
                                                        <div className="text-xs text-muted-foreground">
                                                            {m.job_title}
                                                        </div>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {m.department ?? '-'}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {m.capacity_hours_per_week}h
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {m.total_allocated_hours > 0
                                                    ? `${m.total_allocated_hours}h`
                                                    : '-'}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums">
                                                {m.actual_hours > 0 ? `${m.actual_hours}h` : '-'}
                                            </TableCell>
                                            <TableCell
                                                className={`text-right tabular-nums ${m.available_hours < 0 ? 'font-medium text-red-600' : ''}`}
                                            >
                                                {m.available_hours !== m.capacity_hours_per_week
                                                    ? `${m.available_hours}h`
                                                    : '-'}
                                            </TableCell>
                                            <TableCell>
                                                <AllocationBar
                                                    allocated={m.total_allocated_hours}
                                                    capacity={m.capacity_hours_per_week}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <StatusBadge
                                                    allocated={m.total_allocated_hours}
                                                    capacity={m.capacity_hours_per_week}
                                                />
                                            </TableCell>
                                        </TableRow>
                                        {isExpanded &&
                                            m.projects.map((p) => (
                                                <TableRow
                                                    key={`${m.id}-${p.project_id}`}
                                                    className="bg-muted/30"
                                                >
                                                    <TableCell />
                                                    <TableCell className="pl-8">
                                                        <span className="text-sm">
                                                            {p.project_name}
                                                        </span>
                                                        <span className="ml-1.5 text-xs text-muted-foreground">
                                                            {p.project_code}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell>
                                                        <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ring-border">
                                                            {p.role}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell />
                                                    <TableCell className="text-right tabular-nums text-sm">
                                                        {p.planned_hours_per_week > 0
                                                            ? `${p.planned_hours_per_week}h`
                                                            : '-'}
                                                    </TableCell>
                                                    <TableCell className="text-right tabular-nums text-sm">
                                                        {p.actual_hours > 0 ? `${p.actual_hours}h` : '-'}
                                                    </TableCell>
                                                    <TableCell />
                                                    <TableCell />
                                                    <TableCell />
                                                </TableRow>
                                            ))}
                                    </Fragment>
                                );
                            })}
                        </TableBody>
                    </Table>
                </div>
            )}
        </div>
    );
}

ResourceIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
