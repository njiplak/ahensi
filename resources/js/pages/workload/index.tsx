import { ChevronRight, LoaderCircle, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import AppLayout from '@/layouts/app-layout';

type ProjectBreakdown = { project_name: string; project_code: string; task_count: number; estimated_hours: number };
type StatusBreakdown = { status: string; count: number };

type WorkloadMember = {
    id: number;
    name: string;
    job_title: string | null;
    department: string | null;
    capacity: number;
    total_tasks: number;
    estimated_hours: number;
    by_project: ProjectBreakdown[];
    by_status: StatusBreakdown[];
};

type Summary = { total_members: number; total_tasks: number; total_estimated_hours: number };

const statusColors: Record<string, string> = {
    todo: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    in_progress: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    in_review: 'bg-purple-50 text-purple-700 ring-purple-600/20',
};

function SummaryCard({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
        </div>
    );
}

export default function WorkloadIndex() {
    const [members, setMembers] = useState<WorkloadMember[]>([]);
    const [summary, setSummary] = useState<Summary>({ total_members: 0, total_tasks: 0, total_estimated_hours: 0 });
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState<Set<number>>(new Set());

    const reload = useCallback(async () => {
        setLoading(true);
        const res = await fetch('/backoffice/workload/fetch');
        if (res.ok) {
            const json = await res.json();
            setMembers(json.members ?? []);
            setSummary(json.summary ?? summary);
        }
        setLoading(false);
    }, []);

    useEffect(() => { reload(); }, [reload]);

    const toggle = (id: number) => {
        setExpanded((prev) => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    if (loading) {
        return (
            <div className="flex flex-col gap-4">
                <h1 className="text-xl font-semibold">Workload</h1>
                <div className="flex justify-center py-12"><LoaderCircle className="size-5 animate-spin text-muted-foreground" /></div>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-4">
            <div>
                <h1 className="text-xl font-semibold">Workload</h1>
                <p className="text-sm text-muted-foreground">Task load per team member across all projects</p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <SummaryCard label="Active Members" value={String(summary.total_members)} />
                <SummaryCard label="Total Active Tasks" value={String(summary.total_tasks)} />
                <SummaryCard label="Total Estimated Hours" value={`${summary.total_estimated_hours}h`} />
            </div>

            {members.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
                    <Users className="mb-2 size-8 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">No team members have active tasks assigned.</p>
                </div>
            ) : (
                <div className="space-y-2">
                    {members.map((m) => {
                        const isExpanded = expanded.has(m.id);
                        const loadPct = m.capacity > 0 ? Math.round((m.estimated_hours / m.capacity) * 100) : 0;
                        const barColor = loadPct > 100 ? 'bg-red-500' : loadPct > 80 ? 'bg-orange-500' : 'bg-green-500';

                        return (
                            <div key={m.id} className="rounded-xl border border-border bg-card shadow-sm">
                                <button
                                    type="button"
                                    className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-accent/50"
                                    onClick={() => toggle(m.id)}
                                >
                                    <ChevronRight className={`size-4 shrink-0 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm font-medium">{m.name}</span>
                                            {m.job_title && <span className="text-xs text-muted-foreground">{m.job_title}</span>}
                                            {m.department && (
                                                <Badge variant="secondary" className="text-[10px]">{m.department}</Badge>
                                            )}
                                        </div>
                                        <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                                            <span>{m.total_tasks} task{m.total_tasks !== 1 ? 's' : ''}</span>
                                            <span>{m.estimated_hours}h estimated</span>
                                            {m.by_status.map((s) => (
                                                <span key={s.status} className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset ${statusColors[s.status] ?? ''}`}>
                                                    {s.count} {s.status.replace('_', ' ')}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="flex w-32 shrink-0 items-center gap-2">
                                        <div className="h-1.5 flex-1 rounded-full bg-muted">
                                            <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(loadPct, 100)}%` }} />
                                        </div>
                                        <span className={`text-xs font-medium tabular-nums ${loadPct > 100 ? 'text-red-600' : ''}`}>{loadPct}%</span>
                                    </div>
                                </button>

                                {isExpanded && m.by_project.length > 0 && (
                                    <div className="border-t px-4 py-3">
                                        <div className="space-y-1.5">
                                            {m.by_project.map((p, i) => (
                                                <div key={i} className="flex items-center justify-between text-sm">
                                                    <div>
                                                        <span className="font-medium">{p.project_name}</span>
                                                        <span className="ml-1.5 text-xs text-muted-foreground">{p.project_code}</span>
                                                    </div>
                                                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                                        <span>{p.task_count} task{p.task_count !== 1 ? 's' : ''}</span>
                                                        {p.estimated_hours > 0 && <span>{p.estimated_hours}h</span>}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

WorkloadIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
