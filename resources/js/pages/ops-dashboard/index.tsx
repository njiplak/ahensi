import {
    AlertTriangle,
    BarChart3,
    Calendar,
    CheckCircle2,
    Clock,
    FolderKanban,
    Loader2,
    TrendingUp,
    Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import AppLayout from '@/layouts/app-layout';

type ProjectHealth = {
    id: number;
    name: string;
    code: string;
    client_name: string;
    status: string;
    priority: string;
    due_date: string | null;
    is_overdue: boolean;
    total_tasks: number;
    done_tasks: number;
    overdue_tasks: number;
    blocked_tasks: number;
    progress: number;
    estimated_hours: number;
    tracked_hours: number;
    budget_amount: number;
};

type OverdueTask = {
    id: number;
    name: string;
    status: string;
    priority: string;
    due_date: string;
    days_overdue: number;
    project: { id: number; name: string; code: string } | null;
    assignees: { id: number; name: string }[];
};

type Utilization = {
    id: number;
    name: string;
    job_title: string | null;
    capacity_hours: number;
    tracked_hours: number;
    billable_hours: number;
    utilization_pct: number;
    billable_pct: number;
};

type TaskDistribution = {
    status: string;
    count: number;
};

type Summary = {
    active_projects: number;
    on_hold_projects: number;
    active_tasks: number;
    overdue_tasks: number;
    completed_this_week: number;
    billable_hours_week: number;
    billable_hours_month: number;
    total_hours_month: number;
    billable_ratio: number;
};

type DashboardData = {
    summary: Summary;
    project_health: ProjectHealth[];
    overdue_tasks: OverdueTask[];
    utilization: Utilization[];
    task_distribution: TaskDistribution[];
};

const priorityColors: Record<string, string> = {
    low: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    medium: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    high: 'bg-orange-50 text-orange-700 ring-orange-600/20',
    urgent: 'bg-red-50 text-red-700 ring-red-600/10',
};

const statusLabels: Record<string, string> = {
    todo: 'To Do',
    in_progress: 'In Progress',
    in_review: 'In Review',
    done: 'Done',
    blocked: 'Blocked',
};

const statusColors: Record<string, string> = {
    todo: 'bg-gray-400',
    in_progress: 'bg-blue-500',
    in_review: 'bg-yellow-500',
    done: 'bg-green-500',
    blocked: 'bg-red-500',
};

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
    return <div className={`rounded-xl border bg-card p-4 shadow-sm ${className}`}>{children}</div>;
}

function StatCard({ label, value, sub, icon: Icon, color }: {
    label: string; value: string; sub?: string; icon: typeof TrendingUp; color?: string;
}) {
    return (
        <Card>
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm text-muted-foreground">{label}</p>
                    <p className={`mt-1 text-2xl font-semibold tabular-nums ${color ?? ''}`}>{value}</p>
                    {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
                </div>
                <Icon className="size-5 text-muted-foreground" />
            </div>
        </Card>
    );
}

function formatDate(date: string | null): string {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function OpsDashboardIndex() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchData = useCallback(async () => {
        try {
            const res = await fetch('/backoffice/ops-dashboard/data', {
                headers: { Accept: 'application/json' },
            });
            if (res.ok) {
                const json = await res.json();
                setData(json);
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    if (loading || !data) {
        return (
            <div className="flex flex-col gap-4">
                <h1 className="text-xl font-semibold">Operations Dashboard</h1>
                <div className="flex justify-center py-12">
                    <Loader2 className="size-6 animate-spin text-muted-foreground" />
                </div>
            </div>
        );
    }

    const { summary } = data;

    return (
        <div className="flex flex-col gap-5">
            <div>
                <h1 className="text-2xl font-bold">Operations Dashboard</h1>
                <p className="text-sm text-muted-foreground">
                    {summary.overdue_tasks > 0
                        ? `${summary.overdue_tasks} overdue task${summary.overdue_tasks > 1 ? 's' : ''} need attention`
                        : 'All tasks on track'}
                </p>
            </div>

            {/* Top Stats */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5">
                <StatCard
                    label="Active Projects"
                    value={String(summary.active_projects)}
                    sub={summary.on_hold_projects > 0 ? `${summary.on_hold_projects} on hold` : undefined}
                    icon={FolderKanban}
                />
                <StatCard
                    label="Active Tasks"
                    value={String(summary.active_tasks)}
                    sub={`${summary.completed_this_week} done this week`}
                    icon={CheckCircle2}
                />
                <StatCard
                    label="Overdue Tasks"
                    value={String(summary.overdue_tasks)}
                    color={summary.overdue_tasks > 0 ? 'text-red-600' : 'text-green-600'}
                    icon={AlertTriangle}
                />
                <StatCard
                    label="Billable (Week)"
                    value={`${summary.billable_hours_week}h`}
                    icon={Clock}
                />
                <StatCard
                    label="Billable (Month)"
                    value={`${summary.billable_hours_month}h`}
                    sub={`${summary.billable_ratio}% of ${summary.total_hours_month}h total`}
                    icon={BarChart3}
                />
            </div>

            {/* Task Distribution */}
            {data.task_distribution.length > 0 && (
                <Card>
                    <h2 className="mb-3 text-sm font-semibold">Task Distribution (Active Projects)</h2>
                    <div className="flex gap-1 overflow-hidden rounded-full">
                        {data.task_distribution.map((d) => {
                            const total = data.task_distribution.reduce((s, x) => s + x.count, 0);
                            const pct = total > 0 ? (d.count / total) * 100 : 0;
                            return (
                                <div
                                    key={d.status}
                                    className={`h-4 ${statusColors[d.status] ?? 'bg-gray-300'}`}
                                    style={{ width: `${Math.max(pct, 2)}%` }}
                                    title={`${statusLabels[d.status] ?? d.status}: ${d.count}`}
                                />
                            );
                        })}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3">
                        {data.task_distribution.map((d) => (
                            <div key={d.status} className="flex items-center gap-1.5 text-xs">
                                <div className={`size-2 rounded-full ${statusColors[d.status] ?? 'bg-gray-300'}`} />
                                <span className="text-muted-foreground">{statusLabels[d.status] ?? d.status}</span>
                                <span className="font-medium">{d.count}</span>
                            </div>
                        ))}
                    </div>
                </Card>
            )}

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Project Health */}
                <Card className="lg:row-span-2">
                    <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                        <FolderKanban className="size-4" />
                        Project Health
                    </h2>
                    {data.project_health.length === 0 ? (
                        <p className="py-4 text-center text-sm text-muted-foreground">No active projects.</p>
                    ) : (
                        <div className="space-y-2">
                            {data.project_health.map((p) => (
                                <div key={p.id} className={`rounded-lg border p-3 ${p.is_overdue ? 'border-red-200 bg-red-50/30' : ''}`}>
                                    <div className="flex items-center justify-between">
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2">
                                                <span className="truncate text-sm font-medium">{p.name}</span>
                                                <span className="text-xs text-muted-foreground">{p.code}</span>
                                                {p.is_overdue && (
                                                    <Badge variant="destructive" className="text-[10px]">Overdue</Badge>
                                                )}
                                            </div>
                                            <p className="text-xs text-muted-foreground">{p.client_name}</p>
                                        </div>
                                        <span className="text-sm font-semibold tabular-nums">{p.progress}%</span>
                                    </div>
                                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                                        <div
                                            className={`h-full rounded-full transition-all ${
                                                p.progress >= 100 ? 'bg-green-500' : p.progress >= 60 ? 'bg-blue-500' : p.progress >= 30 ? 'bg-orange-500' : 'bg-red-500'
                                            }`}
                                            style={{ width: `${p.progress}%` }}
                                        />
                                    </div>
                                    <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                                        <span>{p.done_tasks}/{p.total_tasks} tasks</span>
                                        {p.overdue_tasks > 0 && (
                                            <span className="text-red-600">{p.overdue_tasks} overdue</span>
                                        )}
                                        {p.tracked_hours > 0 && (
                                            <span className={p.estimated_hours > 0 && p.tracked_hours > p.estimated_hours ? 'text-red-600' : ''}>
                                                {p.tracked_hours}h / {p.estimated_hours}h
                                            </span>
                                        )}
                                        {p.due_date && (
                                            <span className="flex items-center gap-0.5">
                                                <Calendar className="size-3" />
                                                {formatDate(p.due_date)}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>

                {/* Overdue Tasks */}
                <Card>
                    <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                        <AlertTriangle className="size-4 text-red-500" />
                        Overdue Tasks ({data.overdue_tasks.length})
                    </h2>
                    {data.overdue_tasks.length === 0 ? (
                        <p className="py-4 text-center text-sm text-muted-foreground">No overdue tasks.</p>
                    ) : (
                        <div className="space-y-1.5">
                            {data.overdue_tasks.slice(0, 10).map((t) => (
                                <div key={t.id} className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50/50 px-3 py-1.5">
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium">{t.name}</p>
                                        <p className="text-xs text-muted-foreground">
                                            {t.project?.code} — {t.assignees.map((a) => a.name).join(', ') || 'Unassigned'}
                                        </p>
                                    </div>
                                    <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset ${priorityColors[t.priority] ?? ''}`}>
                                        {t.priority}
                                    </span>
                                    <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-700">
                                        {t.days_overdue}d
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </Card>

                {/* Team Utilization */}
                <Card>
                    <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                        <Users className="size-4" />
                        Team Utilization (This Week)
                    </h2>
                    {data.utilization.length === 0 ? (
                        <p className="py-4 text-center text-sm text-muted-foreground">No time tracked this week.</p>
                    ) : (
                        <div className="space-y-2">
                            {data.utilization.map((u) => {
                                const barColor = u.utilization_pct > 100
                                    ? 'bg-red-500'
                                    : u.utilization_pct > 80
                                        ? 'bg-orange-500'
                                        : u.utilization_pct > 0
                                            ? 'bg-green-500'
                                            : 'bg-gray-300';

                                return (
                                    <div key={u.id} className="flex items-center gap-3">
                                        <div className="w-28 min-w-0">
                                            <p className="truncate text-sm font-medium">{u.name}</p>
                                        </div>
                                        <div className="flex flex-1 items-center gap-2">
                                            <div className="h-2 flex-1 rounded-full bg-muted">
                                                <div
                                                    className={`h-full rounded-full ${barColor}`}
                                                    style={{ width: `${Math.min(u.utilization_pct, 100)}%` }}
                                                />
                                            </div>
                                            <span className={`w-10 text-right text-xs font-medium tabular-nums ${u.utilization_pct > 100 ? 'text-red-600' : ''}`}>
                                                {u.utilization_pct}%
                                            </span>
                                        </div>
                                        <div className="w-20 text-right text-xs text-muted-foreground">
                                            <span className="font-medium">{u.billable_hours}h</span>
                                            <span> / {u.capacity_hours}h</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </Card>
            </div>
        </div>
    );
}

OpsDashboardIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
