import { useCallback, useEffect, useState } from 'react';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ReferenceLine,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AppLayout from '@/layouts/app-layout';
import type { BudgetProject, ProfitableProject, UtilizationMember, UtilizationSummary } from '@/types/analytics';

function formatCurrency(amount: number): string {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

function SummaryCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
    return (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className={`mt-1 text-2xl font-semibold tabular-nums ${color ?? ''}`}>{value}</p>
            {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
        </div>
    );
}

function marginColor(pct: number): string {
    if (pct > 30) return 'text-green-600';
    if (pct >= 10) return 'text-orange-600';
    return 'text-red-600';
}

function budgetStatusBadge(pct: number | null) {
    if (pct === null) return null;
    if (pct > 100) return <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-600/10">Over Budget</span>;
    if (pct >= 80) return <span className="inline-flex items-center rounded-full bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700 ring-1 ring-inset ring-orange-600/20">At Risk</span>;
    return <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">On Track</span>;
}

function ProgressBar({ percent, className }: { percent: number; className?: string }) {
    const width = Math.min(percent, 100);
    const barColor = percent > 100 ? 'bg-red-500' : percent >= 80 ? 'bg-orange-500' : 'bg-green-500';
    return (
        <div className={`flex items-center gap-2 ${className ?? ''}`}>
            <div className="h-1.5 w-16 rounded-full bg-muted">
                <div className={`h-full rounded-full ${barColor}`} style={{ width: `${width}%` }} />
            </div>
            <span className={`text-xs tabular-nums ${percent > 100 ? 'font-medium text-red-600' : ''}`}>{percent}%</span>
        </div>
    );
}

// ─── Tab 1: Project Profitability ───

function ProfitabilityTab() {
    const [projects, setProjects] = useState<ProfitableProject[]>([]);
    const [loading, setLoading] = useState(true);

    const reload = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch('/backoffice/analytics/project-profitability');
            const json = await res.json();
            setProjects(json.data ?? []);
        } finally { setLoading(false); }
    }, []);

    useEffect(() => { reload(); }, [reload]);

    if (loading) return <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">Loading profitability data...</div>;

    const totalRevenue = projects.reduce((s, p) => s + p.revenue, 0);
    const totalCost = projects.reduce((s, p) => s + p.cost, 0);
    const totalProfit = totalRevenue - totalCost;
    const avgMargin = totalRevenue > 0 ? Math.round((totalProfit / totalRevenue) * 100) : 0;

    const chartData = projects.slice(0, 10).map((p) => ({
        name: p.code,
        revenue: p.revenue,
        cost: p.cost,
        profit: p.profit,
    }));

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <SummaryCard label="Total Revenue" value={formatCurrency(totalRevenue)} />
                <SummaryCard label="Total Cost" value={formatCurrency(totalCost)} />
                <SummaryCard label="Total Profit" value={formatCurrency(totalProfit)} color={totalProfit >= 0 ? 'text-green-600' : 'text-red-600'} />
                <SummaryCard label="Avg Margin" value={`${avgMargin}%`} color={marginColor(avgMargin)} />
            </div>

            {chartData.length > 0 && (
                <div className="rounded-xl border bg-card p-5 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold text-muted-foreground">Top Projects by Profit</h3>
                    <ResponsiveContainer width="100%" height={Math.max(chartData.length * 40, 200)}>
                        <BarChart data={chartData} layout="vertical" margin={{ left: 60, right: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                            <XAxis type="number" tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} />
                            <YAxis type="category" dataKey="name" width={55} tick={{ fontSize: 12 }} />
                            <Tooltip formatter={(v: number) => formatCurrency(v)} />
                            <Bar dataKey="revenue" name="Revenue" fill="#22c55e" radius={[0, 4, 4, 0]} />
                            <Bar dataKey="cost" name="Cost" fill="#ef4444" radius={[0, 4, 4, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}

            <div className="rounded-xl border bg-card shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Project</TableHead>
                            <TableHead>Client</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead className="text-right">Revenue</TableHead>
                            <TableHead className="text-right">Cost</TableHead>
                            <TableHead className="text-right">Profit</TableHead>
                            <TableHead className="text-right">Margin</TableHead>
                            <TableHead className="text-right">Hours</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {projects.length === 0 ? (
                            <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">No project data available.</TableCell></TableRow>
                        ) : projects.map((p) => (
                            <TableRow key={p.id}>
                                <TableCell>
                                    <div className="font-medium">{p.name}</div>
                                    <div className="text-xs text-muted-foreground">{p.code}</div>
                                </TableCell>
                                <TableCell className="text-sm">{p.client_name ?? '-'}</TableCell>
                                <TableCell><span className="text-sm capitalize">{p.type.replace('_', ' ')}</span></TableCell>
                                <TableCell className="text-right tabular-nums">{formatCurrency(p.revenue)}</TableCell>
                                <TableCell className="text-right tabular-nums">{formatCurrency(p.cost)}</TableCell>
                                <TableCell className={`text-right font-medium tabular-nums ${p.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(p.profit)}</TableCell>
                                <TableCell className={`text-right font-medium tabular-nums ${marginColor(p.margin_percent)}`}>{p.margin_percent}%</TableCell>
                                <TableCell className="text-right tabular-nums">{p.total_hours}h</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

// ─── Tab 2: Team Utilization ───

type UtilPeriod = 'week' | 'month' | 'quarter';

function UtilizationTab() {
    const [members, setMembers] = useState<UtilizationMember[]>([]);
    const [summary, setSummary] = useState<UtilizationSummary | null>(null);
    const [period, setPeriod] = useState<UtilPeriod>('week');
    const [loading, setLoading] = useState(true);

    const reload = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch(`/backoffice/analytics/team-utilization?period=${period}`);
            const json = await res.json();
            setMembers(json.data ?? []);
            setSummary(json.summary ?? null);
        } finally { setLoading(false); }
    }, [period]);

    useEffect(() => { reload(); }, [reload]);

    const chartData = members.map((m) => ({
        name: m.name.split(' ')[0],
        billable: m.billable_hours,
        nonBillable: m.non_billable_hours,
        remaining: Math.max(m.capacity - m.total_hours, 0),
    }));

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-end">
                <div className="flex items-center gap-1 rounded-lg border bg-muted/50 p-0.5">
                    {(['week', 'month', 'quarter'] as UtilPeriod[]).map((p) => (
                        <Button key={p} size="sm" variant={period === p ? 'secondary' : 'ghost'} className="h-7 px-3 text-xs capitalize" onClick={() => setPeriod(p)}>
                            This {p === 'week' ? 'Week' : p === 'month' ? 'Month' : 'Quarter'}
                        </Button>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">Loading utilization data...</div>
            ) : (
                <>
                    {summary && (
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                            <SummaryCard label="Avg Utilization" value={`${summary.avg_utilization}%`} sub={`Target: ${summary.target_benchmark}%`} color={summary.avg_utilization >= summary.target_benchmark ? 'text-green-600' : 'text-orange-600'} />
                            <SummaryCard label="Avg Billable %" value={`${summary.avg_billable_percent}%`} />
                            <SummaryCard label="Total Hours Logged" value={`${summary.total_actual}h`} sub={`of ${summary.total_capacity}h capacity`} />
                            <SummaryCard label="Team Size" value={`${summary.member_count}`} />
                        </div>
                    )}

                    {chartData.length > 0 && (
                        <div className="rounded-xl border bg-card p-5 shadow-sm">
                            <h3 className="mb-4 text-sm font-semibold text-muted-foreground">Utilization by Member</h3>
                            <ResponsiveContainer width="100%" height={Math.max(chartData.length * 36, 200)}>
                                <BarChart data={chartData} layout="vertical" margin={{ left: 70, right: 20 }}>
                                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                                    <XAxis type="number" unit="h" />
                                    <YAxis type="category" dataKey="name" width={65} tick={{ fontSize: 12 }} />
                                    <Tooltip formatter={(v: number) => `${v}h`} />
                                    {summary && <ReferenceLine x={summary.target_benchmark / 100 * (members[0]?.capacity ?? 40)} stroke="#f59e0b" strokeDasharray="3 3" label={{ value: `${summary.target_benchmark}%`, position: 'top', fontSize: 11 }} />}
                                    <Bar dataKey="billable" name="Billable" stackId="a" fill="#22c55e" />
                                    <Bar dataKey="nonBillable" name="Non-billable" stackId="a" fill="#94a3b8" />
                                    <Bar dataKey="remaining" name="Available" stackId="a" fill="#e2e8f0" radius={[0, 4, 4, 0]} />
                                </BarChart>
                              </ResponsiveContainer>
                        </div>
                    )}

                    <div className="rounded-xl border bg-card shadow-sm">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Department</TableHead>
                                    <TableHead className="text-right">Capacity</TableHead>
                                    <TableHead className="text-right">Total</TableHead>
                                    <TableHead className="text-right">Billable</TableHead>
                                    <TableHead>Utilization</TableHead>
                                    <TableHead>Billable %</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {members.length === 0 ? (
                                    <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">No team data available.</TableCell></TableRow>
                                ) : members.map((m) => (
                                    <TableRow key={m.id}>
                                        <TableCell>
                                            <div className="font-medium">{m.name}</div>
                                            {m.job_title && <div className="text-xs text-muted-foreground">{m.job_title}</div>}
                                        </TableCell>
                                        <TableCell className="text-sm">{m.department ?? '-'}</TableCell>
                                        <TableCell className="text-right tabular-nums">{m.capacity}h</TableCell>
                                        <TableCell className="text-right tabular-nums">{m.total_hours}h</TableCell>
                                        <TableCell className="text-right tabular-nums">{m.billable_hours}h</TableCell>
                                        <TableCell><ProgressBar percent={m.utilization_percent} /></TableCell>
                                        <TableCell><ProgressBar percent={m.billable_percent} /></TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </>
            )}
        </div>
    );
}

// ─── Tab 3: Budget vs Actual ───

function BudgetTab() {
    const [projects, setProjects] = useState<BudgetProject[]>([]);
    const [loading, setLoading] = useState(true);

    const reload = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch('/backoffice/analytics/budget-vs-actual');
            const json = await res.json();
            setProjects(json.data ?? []);
        } finally { setLoading(false); }
    }, []);

    useEffect(() => { reload(); }, [reload]);

    if (loading) return <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">Loading budget data...</div>;

    const onTrack = projects.filter((p) => p.budget_percent !== null && p.budget_percent < 80).length;
    const atRisk = projects.filter((p) => p.budget_percent !== null && p.budget_percent >= 80 && p.budget_percent <= 100).length;
    const overBudget = projects.filter((p) => p.budget_percent !== null && p.budget_percent > 100).length;

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <SummaryCard label="On Track" value={`${onTrack}`} color="text-green-600" />
                <SummaryCard label="At Risk" value={`${atRisk}`} color={atRisk > 0 ? 'text-orange-600' : ''} />
                <SummaryCard label="Over Budget" value={`${overBudget}`} color={overBudget > 0 ? 'text-red-600' : ''} />
            </div>

            <div className="rounded-xl border bg-card shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Project</TableHead>
                            <TableHead>Client</TableHead>
                            <TableHead className="text-right">Budget</TableHead>
                            <TableHead className="text-right">Actual Cost</TableHead>
                            <TableHead className="text-right">Remaining</TableHead>
                            <TableHead>Budget Used</TableHead>
                            <TableHead className="text-right">Est Hours</TableHead>
                            <TableHead className="text-right">Actual Hours</TableHead>
                            <TableHead>Hours Used</TableHead>
                            <TableHead>Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {projects.length === 0 ? (
                            <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground">No projects with budgets found.</TableCell></TableRow>
                        ) : projects.map((p) => (
                            <TableRow key={p.id}>
                                <TableCell>
                                    <div className="font-medium">{p.name}</div>
                                    <div className="text-xs text-muted-foreground">{p.code}</div>
                                </TableCell>
                                <TableCell className="text-sm">{p.client_name ?? '-'}</TableCell>
                                <TableCell className="text-right tabular-nums">{p.budget_amount !== null ? formatCurrency(p.budget_amount) : '-'}</TableCell>
                                <TableCell className="text-right tabular-nums">{formatCurrency(p.actual_cost)}</TableCell>
                                <TableCell className={`text-right tabular-nums ${p.budget_remaining !== null && p.budget_remaining < 0 ? 'font-medium text-red-600' : ''}`}>
                                    {p.budget_remaining !== null ? formatCurrency(p.budget_remaining) : '-'}
                                </TableCell>
                                <TableCell>{p.budget_percent !== null ? <ProgressBar percent={p.budget_percent} /> : <span className="text-xs text-muted-foreground">—</span>}</TableCell>
                                <TableCell className="text-right tabular-nums">{p.estimated_hours !== null ? `${p.estimated_hours}h` : '-'}</TableCell>
                                <TableCell className="text-right tabular-nums">{p.actual_hours}h</TableCell>
                                <TableCell>{p.hours_percent !== null ? <ProgressBar percent={p.hours_percent} /> : <span className="text-xs text-muted-foreground">—</span>}</TableCell>
                                <TableCell>{budgetStatusBadge(p.budget_percent ?? p.hours_percent)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

// ─── Tab 4: Billable Ratio ───

type BillableSummary = {
    total_hours: number;
    billable_hours: number;
    non_billable_hours: number;
    billable_ratio: number;
    target: number;
};

type MonthlyRatio = {
    month: string;
    total_hours: number;
    billable_hours: number;
    non_billable_hours: number;
    ratio: number;
};

type DeptRatio = {
    department: string;
    total_hours: number;
    billable_hours: number;
    non_billable_hours: number;
    ratio: number;
};

function BillableRatioTab() {
    const [summary, setSummary] = useState<BillableSummary | null>(null);
    const [monthly, setMonthly] = useState<MonthlyRatio[]>([]);
    const [byDepartment, setByDepartment] = useState<DeptRatio[]>([]);
    const [loading, setLoading] = useState(true);

    const reload = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch('/backoffice/analytics/billable-ratio');
            const json = await res.json();
            setSummary(json.summary ?? null);
            setMonthly(json.monthly ?? []);
            setByDepartment(json.by_department ?? []);
        } finally { setLoading(false); }
    }, []);

    useEffect(() => { reload(); }, [reload]);

    if (loading) return <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">Loading billable ratio data...</div>;

    return (
        <div className="space-y-6">
            {summary && (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                    <SummaryCard label="Billable Ratio" value={`${summary.billable_ratio}%`} sub={`Target: ${summary.target}%`} color={summary.billable_ratio >= summary.target ? 'text-green-600' : 'text-orange-600'} />
                    <SummaryCard label="Billable Hours" value={`${summary.billable_hours}h`} />
                    <SummaryCard label="Non-Billable Hours" value={`${summary.non_billable_hours}h`} />
                    <SummaryCard label="Total Hours" value={`${summary.total_hours}h`} />
                </div>
            )}

            {monthly.length > 0 && (
                <div className="rounded-xl border bg-card p-5 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold text-muted-foreground">Monthly Trend (Last 6 Months)</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <AreaChart data={monthly} margin={{ left: 10, right: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                            <YAxis unit="h" />
                            <Tooltip formatter={(v: number) => `${v}h`} />
                            {summary && <ReferenceLine y={summary.target / 100 * (monthly[0]?.total_hours || 0)} stroke="#f59e0b" strokeDasharray="3 3" />}
                            <Area type="monotone" dataKey="billable_hours" name="Billable" stackId="1" fill="#22c55e" stroke="#16a34a" fillOpacity={0.6} />
                            <Area type="monotone" dataKey="non_billable_hours" name="Non-billable" stackId="1" fill="#94a3b8" stroke="#64748b" fillOpacity={0.4} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            )}

            {byDepartment.length > 0 && (
                <div className="rounded-xl border bg-card shadow-sm">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Department</TableHead>
                                <TableHead className="text-right">Total Hours</TableHead>
                                <TableHead className="text-right">Billable</TableHead>
                                <TableHead className="text-right">Non-Billable</TableHead>
                                <TableHead>Billable Ratio</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {byDepartment.map((d) => (
                                <TableRow key={d.department}>
                                    <TableCell className="font-medium">{d.department}</TableCell>
                                    <TableCell className="text-right tabular-nums">{d.total_hours}h</TableCell>
                                    <TableCell className="text-right tabular-nums">{d.billable_hours}h</TableCell>
                                    <TableCell className="text-right tabular-nums">{d.non_billable_hours}h</TableCell>
                                    <TableCell><ProgressBar percent={d.ratio} /></TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
        </div>
    );
}

// ─── Tab 5: Revenue Recognition ───

type RevenueProject = {
    id: number;
    name: string;
    code: string;
    client_name: string;
    type: string;
    status: string;
    earned: number;
    invoiced: number;
    paid: number;
    gap: number;
    recognition_pct: number;
};

function RevenueRecognitionTab() {
    const [projects, setProjects] = useState<RevenueProject[]>([]);
    const [summary, setSummary] = useState({ total_earned: 0, total_invoiced: 0, total_paid: 0, total_gap: 0, recognition_pct: 0 });
    const [loading, setLoading] = useState(true);

    const reload = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch('/backoffice/analytics/revenue-recognition');
            const json = await res.json();
            setProjects(json.projects ?? []);
            setSummary(json.summary ?? summary);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { reload(); }, [reload]);

    if (loading) return <div className="flex justify-center py-12"><div className="size-5 animate-spin rounded-full border-2 border-primary border-t-transparent" /></div>;

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                <SummaryCard label="Total Earned" value={formatCurrency(summary.total_earned)} />
                <SummaryCard label="Total Invoiced" value={formatCurrency(summary.total_invoiced)} />
                <SummaryCard label="Total Paid" value={formatCurrency(summary.total_paid)} color="text-green-600" />
                <SummaryCard label="Uninvoiced Gap" value={formatCurrency(summary.total_gap)} color={summary.total_gap > 0 ? 'text-orange-600' : 'text-green-600'} />
                <SummaryCard label="Recognition Rate" value={`${summary.recognition_pct}%`} sub="invoiced / earned" />
            </div>

            {projects.length > 0 && (
                <div className="overflow-x-auto rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Project</TableHead>
                                <TableHead>Client</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead className="text-right">Earned</TableHead>
                                <TableHead className="text-right">Invoiced</TableHead>
                                <TableHead className="text-right">Paid</TableHead>
                                <TableHead className="text-right">Gap</TableHead>
                                <TableHead>Recognition</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {projects.map((p) => (
                                <TableRow key={p.id}>
                                    <TableCell>
                                        <div className="font-medium">{p.name}</div>
                                        <div className="text-xs text-muted-foreground">{p.code}</div>
                                    </TableCell>
                                    <TableCell>{p.client_name}</TableCell>
                                    <TableCell className="capitalize">{p.type.replace('_', ' ')}</TableCell>
                                    <TableCell className="text-right tabular-nums">{formatCurrency(p.earned)}</TableCell>
                                    <TableCell className="text-right tabular-nums">{formatCurrency(p.invoiced)}</TableCell>
                                    <TableCell className="text-right tabular-nums text-green-600">{formatCurrency(p.paid)}</TableCell>
                                    <TableCell className={`text-right tabular-nums font-medium ${p.gap > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                                        {p.gap > 0 ? '+' : ''}{formatCurrency(p.gap)}
                                    </TableCell>
                                    <TableCell><ProgressBar percent={p.recognition_pct} /></TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            )}
        </div>
    );
}

// ─── Tab 6: Client LTV ───

function ClientLtvTab() {
    const [data, setData] = useState<any[]>([]);
    const [summary, setSummary] = useState<any>({});
    const [loading, setLoading] = useState(true);

    const reload = useCallback(async () => {
        setLoading(true);
        try { const res = await fetch('/backoffice/analytics/client-ltv'); const json = await res.json(); setData(json.data ?? []); setSummary(json.summary ?? {}); } finally { setLoading(false); }
    }, []);
    useEffect(() => { reload(); }, [reload]);

    if (loading) return <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">Loading client LTV data...</div>;

    const chartData = data.slice(0, 10).map((c: any) => ({ name: c.name.length > 15 ? c.name.slice(0, 15) + '...' : c.name, ltv: c.ltv }));

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <SummaryCard label="Total Client LTV" value={formatCurrency(summary.total_ltv ?? 0)} />
                <SummaryCard label="Avg LTV" value={formatCurrency(summary.avg_ltv ?? 0)} />
                <SummaryCard label="Avg Project Value" value={formatCurrency(summary.avg_project_value ?? 0)} />
                <SummaryCard label="Repeat Rate" value={`${summary.repeat_rate ?? 0}%`} sub={`${summary.client_count ?? 0} clients`} color={(summary.repeat_rate ?? 0) >= 30 ? 'text-green-600' : 'text-orange-600'} />
            </div>
            {chartData.length > 0 && (
                <div className="rounded-xl border bg-card p-5 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold text-muted-foreground">Top Clients by Lifetime Value</h3>
                    <ResponsiveContainer width="100%" height={Math.max(chartData.length * 36, 200)}>
                        <BarChart data={chartData} layout="vertical" margin={{ left: 100, right: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                            <XAxis type="number" tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} />
                            <YAxis type="category" dataKey="name" width={95} tick={{ fontSize: 11 }} />
                            <Tooltip formatter={(v: number) => formatCurrency(v)} />
                            <Bar dataKey="ltv" name="LTV" fill="#6366f1" radius={[0, 4, 4, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}
            <div className="rounded-xl border bg-card shadow-sm">
                <Table>
                    <TableHeader><TableRow>
                        <TableHead>Client</TableHead><TableHead>Industry</TableHead><TableHead>Tier</TableHead>
                        <TableHead className="text-right">LTV</TableHead><TableHead className="text-right">Projects</TableHead>
                        <TableHead className="text-right">Avg Value</TableHead><TableHead className="text-right">Tenure</TableHead><TableHead>Repeat</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                        {data.length === 0 ? <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">No client data.</TableCell></TableRow> :
                        data.map((c: any) => (
                            <TableRow key={c.id}>
                                <TableCell className="font-medium">{c.name}</TableCell>
                                <TableCell className="text-sm">{c.industry ?? '-'}</TableCell>
                                <TableCell className="text-sm capitalize">{c.revenue_tier ?? '-'}</TableCell>
                                <TableCell className="text-right tabular-nums font-medium">{formatCurrency(c.ltv)}</TableCell>
                                <TableCell className="text-right tabular-nums">{c.project_count}</TableCell>
                                <TableCell className="text-right tabular-nums">{formatCurrency(c.avg_project_value)}</TableCell>
                                <TableCell className="text-right tabular-nums">{c.tenure_months}mo</TableCell>
                                <TableCell>{c.is_repeat ? <Badge variant="default" className="bg-green-100 text-green-700">Repeat</Badge> : <Badge variant="secondary">One-time</Badge>}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

// ─── Tab 7: Client Concentration Risk ───

function ConcentrationTab() {
    const [data, setData] = useState<any[]>([]);
    const [summary, setSummary] = useState<any>({});
    const [loading, setLoading] = useState(true);

    const reload = useCallback(async () => {
        setLoading(true);
        try { const res = await fetch('/backoffice/analytics/client-concentration'); const json = await res.json(); setData(json.data ?? []); setSummary(json.summary ?? {}); } finally { setLoading(false); }
    }, []);
    useEffect(() => { reload(); }, [reload]);

    if (loading) return <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">Loading concentration data...</div>;

    const riskColor = (level: string) => level === 'high' ? 'text-red-600' : level === 'medium' ? 'text-orange-600' : 'text-green-600';
    const concColor = (level: string) => level === 'High' ? 'text-red-600' : level === 'Moderate' ? 'text-orange-600' : 'text-green-600';

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <SummaryCard label="Concentration" value={summary.concentration_level ?? '-'} sub={`HHI: ${summary.hhi ?? 0}`} color={concColor(summary.concentration_level ?? '')} />
                <SummaryCard label="Top Client Share" value={`${summary.top_client_share ?? 0}%`} color={(summary.top_client_share ?? 0) > 30 ? 'text-red-600' : 'text-green-600'} />
                <SummaryCard label="Top 3 Share" value={`${summary.top_3_share ?? 0}%`} color={(summary.top_3_share ?? 0) > 60 ? 'text-orange-600' : 'text-green-600'} />
                <SummaryCard label="High Risk Clients" value={`${summary.high_risk_count ?? 0}`} color={(summary.high_risk_count ?? 0) > 0 ? 'text-red-600' : 'text-green-600'} />
            </div>
            <div className="rounded-xl border bg-card shadow-sm">
                <Table>
                    <TableHeader><TableRow>
                        <TableHead>Client</TableHead><TableHead>Industry</TableHead>
                        <TableHead className="text-right">Revenue</TableHead><TableHead className="text-right">Share</TableHead>
                        <TableHead className="text-right">Cumulative</TableHead><TableHead>Risk</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                        {data.length === 0 ? <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No revenue data.</TableCell></TableRow> :
                        data.map((c: any) => (
                            <TableRow key={c.id}>
                                <TableCell className="font-medium">{c.name}</TableCell>
                                <TableCell className="text-sm">{c.industry ?? '-'}</TableCell>
                                <TableCell className="text-right tabular-nums">{formatCurrency(c.revenue)}</TableCell>
                                <TableCell className={`text-right tabular-nums font-medium ${riskColor(c.risk_level)}`}>{c.share_pct}%</TableCell>
                                <TableCell className="text-right tabular-nums">{c.cumulative_pct}%</TableCell>
                                <TableCell><span className={`text-sm font-medium capitalize ${riskColor(c.risk_level)}`}>{c.risk_level}</span></TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

// ─── Tab 8: Service Profitability ───

function ServiceProfitabilityTab() {
    const [data, setData] = useState<any[]>([]);
    const [summary, setSummary] = useState<any>({});
    const [loading, setLoading] = useState(true);

    const reload = useCallback(async () => {
        setLoading(true);
        try { const res = await fetch('/backoffice/analytics/service-profitability'); const json = await res.json(); setData(json.data ?? []); setSummary(json.summary ?? {}); } finally { setLoading(false); }
    }, []);
    useEffect(() => { reload(); }, [reload]);

    if (loading) return <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">Loading service data...</div>;

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <SummaryCard label="Total Revenue" value={formatCurrency(summary.total_revenue ?? 0)} />
                <SummaryCard label="Total Est. Cost" value={formatCurrency(summary.total_cost ?? 0)} />
                <SummaryCard label="Total Profit" value={formatCurrency(summary.total_profit ?? 0)} color={(summary.total_profit ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'} />
                <SummaryCard label="Avg Margin" value={`${summary.avg_margin ?? 0}%`} color={marginColor(summary.avg_margin ?? 0)} />
            </div>
            {data.length > 0 && (
                <div className="rounded-xl border bg-card p-5 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold text-muted-foreground">Revenue by Service</h3>
                    <ResponsiveContainer width="100%" height={Math.max(data.length * 36, 150)}>
                        <BarChart data={data} layout="vertical" margin={{ left: 120, right: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                            <XAxis type="number" tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} />
                            <YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 11 }} />
                            <Tooltip formatter={(v: number) => formatCurrency(v)} />
                            <Bar dataKey="revenue" name="Revenue" fill="#22c55e" radius={[0, 4, 4, 0]} />
                            <Bar dataKey="est_cost" name="Est. Cost" fill="#ef4444" radius={[0, 4, 4, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}
            <div className="rounded-xl border bg-card shadow-sm">
                <Table>
                    <TableHeader><TableRow>
                        <TableHead>Service</TableHead><TableHead>Category</TableHead>
                        <TableHead className="text-right">Revenue</TableHead><TableHead className="text-right">Est. Cost</TableHead>
                        <TableHead className="text-right">Profit</TableHead><TableHead className="text-right">Margin</TableHead>
                        <TableHead className="text-right">Proposals</TableHead><TableHead className="text-right">Hours</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                        {data.length === 0 ? <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">No service data.</TableCell></TableRow> :
                        data.map((s: any) => (
                            <TableRow key={s.id}>
                                <TableCell className="font-medium">{s.name}</TableCell>
                                <TableCell className="text-sm">{s.category ?? '-'}</TableCell>
                                <TableCell className="text-right tabular-nums">{formatCurrency(s.revenue)}</TableCell>
                                <TableCell className="text-right tabular-nums">{formatCurrency(s.est_cost)}</TableCell>
                                <TableCell className={`text-right tabular-nums font-medium ${s.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(s.profit)}</TableCell>
                                <TableCell className={`text-right tabular-nums font-medium ${marginColor(s.margin_pct)}`}>{s.margin_pct}%</TableCell>
                                <TableCell className="text-right tabular-nums">{s.proposal_count}</TableCell>
                                <TableCell className="text-right tabular-nums">{s.total_hours}h</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

// ─── Tab 9: Team Performance ───

function TeamPerformanceTab() {
    const [data, setData] = useState<any[]>([]);
    const [summary, setSummary] = useState<any>({});
    const [loading, setLoading] = useState(true);

    const reload = useCallback(async () => {
        setLoading(true);
        try { const res = await fetch('/backoffice/analytics/team-performance'); const json = await res.json(); setData(json.data ?? []); setSummary(json.summary ?? {}); } finally { setLoading(false); }
    }, []);
    useEffect(() => { reload(); }, [reload]);

    if (loading) return <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">Loading team performance...</div>;

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <SummaryCard label="Tasks Completed" value={`${summary.total_tasks_completed ?? 0}`} />
                <SummaryCard label="Hours Logged" value={`${summary.total_hours_logged ?? 0}h`} />
                <SummaryCard label="Avg Completion Rate" value={`${summary.avg_completion_rate ?? 0}%`} color={(summary.avg_completion_rate ?? 0) >= 70 ? 'text-green-600' : 'text-orange-600'} />
                <SummaryCard label="Avg On-Time Rate" value={`${summary.avg_on_time_rate ?? 0}%`} color={(summary.avg_on_time_rate ?? 0) >= 70 ? 'text-green-600' : 'text-orange-600'} />
            </div>
            <div className="rounded-xl border bg-card shadow-sm">
                <Table>
                    <TableHeader><TableRow>
                        <TableHead>Name</TableHead><TableHead>Department</TableHead>
                        <TableHead className="text-right">Tasks</TableHead><TableHead className="text-right">Completed</TableHead>
                        <TableHead>Completion</TableHead><TableHead>On-Time</TableHead>
                        <TableHead className="text-right">Hours</TableHead><TableHead>Billable %</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                        {data.length === 0 ? <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">No performance data.</TableCell></TableRow> :
                        data.map((m: any) => (
                            <TableRow key={m.id}>
                                <TableCell><div className="font-medium">{m.name}</div>{m.job_title && <div className="text-xs text-muted-foreground">{m.job_title}</div>}</TableCell>
                                <TableCell className="text-sm">{m.department ?? '-'}</TableCell>
                                <TableCell className="text-right tabular-nums">{m.total_tasks}</TableCell>
                                <TableCell className="text-right tabular-nums">{m.completed_tasks}</TableCell>
                                <TableCell><ProgressBar percent={m.completion_rate} /></TableCell>
                                <TableCell><ProgressBar percent={m.on_time_rate} /></TableCell>
                                <TableCell className="text-right tabular-nums">{m.total_hours}h</TableCell>
                                <TableCell><ProgressBar percent={m.billable_pct} /></TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}

// ─── Tab 10: Revenue Forecasting ───

function ForecastingTab() {
    const [summary, setSummary] = useState<any>({});
    const [pipeline, setPipeline] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const reload = useCallback(async () => {
        setLoading(true);
        try { const res = await fetch('/backoffice/analytics/revenue-forecasting'); const json = await res.json(); setSummary(json.summary ?? {}); setPipeline(json.pipeline_by_stage ?? []); } finally { setLoading(false); }
    }, []);
    useEffect(() => { reload(); }, [reload]);

    if (loading) return <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">Loading forecast data...</div>;

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                <SummaryCard label="Total Forecast (3mo)" value={formatCurrency(summary.total_forecast ?? 0)} color="text-blue-600" />
                <SummaryCard label="Weighted Pipeline" value={formatCurrency(summary.weighted_pipeline ?? 0)} sub={`Raw: ${formatCurrency(summary.raw_pipeline ?? 0)}`} />
                <SummaryCard label="Retainer Revenue" value={formatCurrency(summary.retainer_revenue ?? 0)} sub="Next 3 months" />
                <SummaryCard label="Scheduled Milestones" value={formatCurrency(summary.scheduled_milestones ?? 0)} sub="Unbilled" />
                <SummaryCard label="Recurring Invoices" value={formatCurrency(summary.recurring_revenue ?? 0)} sub="Next 3 months" />
            </div>
            {pipeline.length > 0 && (
                <div className="rounded-xl border bg-card p-5 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold text-muted-foreground">Pipeline by Stage (Weighted)</h3>
                    <div className="rounded-lg border">
                        <Table>
                            <TableHeader><TableRow>
                                <TableHead>Stage</TableHead><TableHead className="text-right">Deals</TableHead>
                                <TableHead className="text-right">Raw Value</TableHead><TableHead className="text-right">Weight</TableHead>
                                <TableHead className="text-right">Weighted Value</TableHead>
                            </TableRow></TableHeader>
                            <TableBody>
                                {pipeline.map((s: any) => (
                                    <TableRow key={s.stage}>
                                        <TableCell className="font-medium">{s.stage}</TableCell>
                                        <TableCell className="text-right tabular-nums">{s.count}</TableCell>
                                        <TableCell className="text-right tabular-nums">{formatCurrency(s.raw_value)}</TableCell>
                                        <TableCell className="text-right tabular-nums">{(s.weight * 100).toFixed(0)}%</TableCell>
                                        <TableCell className="text-right tabular-nums font-medium">{formatCurrency(s.weighted_value)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">Historical win rate: {summary.historical_win_rate ?? 0}%</p>
                </div>
            )}
        </div>
    );
}

// ─── Tab 11: Sales Pipeline Analytics ───

function SalesPipelineTab() {
    const [funnel, setFunnel] = useState<any[]>([]);
    const [sourceRoi, setSourceRoi] = useState<any[]>([]);
    const [summary, setSummary] = useState<any>({});
    const [loading, setLoading] = useState(true);

    const reload = useCallback(async () => {
        setLoading(true);
        try { const res = await fetch('/backoffice/analytics/sales-pipeline'); const json = await res.json(); setFunnel(json.funnel ?? []); setSourceRoi(json.source_roi ?? []); setSummary(json.summary ?? {}); } finally { setLoading(false); }
    }, []);
    useEffect(() => { reload(); }, [reload]);

    if (loading) return <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">Loading pipeline data...</div>;

    const funnelColors = ['#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd', '#22c55e', '#ef4444'];

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <SummaryCard label="Total Leads" value={`${summary.total_leads ?? 0}`} />
                <SummaryCard label="Win Rate" value={`${summary.win_rate ?? 0}%`} color={(summary.win_rate ?? 0) >= 25 ? 'text-green-600' : 'text-orange-600'} />
                <SummaryCard label="Avg Deal Cycle" value={`${summary.avg_deal_cycle ?? 0} days`} />
                <SummaryCard label="Pipeline Value" value={formatCurrency(summary.pipeline_value ?? 0)} />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-xl border bg-card p-5 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold text-muted-foreground">Conversion Funnel</h3>
                    <div className="space-y-2">
                        {funnel.filter((s: any) => s.stage !== 'lost').map((s: any, idx: number) => {
                            const maxReached = funnel[0]?.reached || 1;
                            const width = maxReached > 0 ? (s.reached / maxReached) * 100 : 0;
                            return (
                                <div key={s.stage} className="flex items-center gap-3">
                                    <span className="w-28 text-right text-xs text-muted-foreground">{s.label}</span>
                                    <div className="flex-1">
                                        <div className="h-7 rounded" style={{ width: `${Math.max(width, 5)}%`, backgroundColor: funnelColors[idx] ?? '#94a3b8' }}>
                                            <span className="flex h-full items-center px-2 text-xs font-medium text-white">{s.reached} ({s.conversion_from_total}%)</span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {sourceRoi.length > 0 && (
                    <div className="rounded-xl border bg-card p-5 shadow-sm">
                        <h3 className="mb-4 text-sm font-semibold text-muted-foreground">Lead Source ROI</h3>
                        <div className="rounded-lg border">
                            <Table>
                                <TableHeader><TableRow>
                                    <TableHead>Source</TableHead><TableHead className="text-right">Total</TableHead>
                                    <TableHead className="text-right">Won</TableHead><TableHead className="text-right">Conv %</TableHead>
                                    <TableHead className="text-right">Won Value</TableHead><TableHead className="text-right">Avg Deal</TableHead>
                                </TableRow></TableHeader>
                                <TableBody>
                                    {sourceRoi.map((s: any) => (
                                        <TableRow key={s.source}>
                                            <TableCell className="font-medium">{s.source}</TableCell>
                                            <TableCell className="text-right tabular-nums">{s.total}</TableCell>
                                            <TableCell className="text-right tabular-nums">{s.won}</TableCell>
                                            <TableCell className={`text-right tabular-nums font-medium ${s.conversion_rate >= 30 ? 'text-green-600' : s.conversion_rate >= 10 ? 'text-orange-600' : 'text-red-600'}`}>{s.conversion_rate}%</TableCell>
                                            <TableCell className="text-right tabular-nums">{formatCurrency(s.won_value)}</TableCell>
                                            <TableCell className="text-right tabular-nums">{formatCurrency(s.avg_deal_size)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// ─── Main Page ───

export default function AnalyticsIndex() {
    return (
        <div className="flex flex-col gap-4">
            <div>
                <h1 className="text-xl font-semibold">Analytics</h1>
                <p className="text-sm text-muted-foreground">Comprehensive agency analytics — profitability, utilization, forecasting, and more.</p>
            </div>

            <Tabs defaultValue="profitability">
                <TabsList variant="line" className="flex-wrap">
                    <TabsTrigger value="profitability">Profitability</TabsTrigger>
                    <TabsTrigger value="utilization">Utilization</TabsTrigger>
                    <TabsTrigger value="budget">Budget</TabsTrigger>
                    <TabsTrigger value="billable">Billable Ratio</TabsTrigger>
                    <TabsTrigger value="revenue">Revenue Rec.</TabsTrigger>
                    <TabsTrigger value="client-ltv">Client LTV</TabsTrigger>
                    <TabsTrigger value="concentration">Concentration</TabsTrigger>
                    <TabsTrigger value="service">Service Profit</TabsTrigger>
                    <TabsTrigger value="team-perf">Team Perf.</TabsTrigger>
                    <TabsTrigger value="forecast">Forecast</TabsTrigger>
                    <TabsTrigger value="pipeline">Sales Pipeline</TabsTrigger>
                </TabsList>

                <TabsContent value="profitability"><ProfitabilityTab /></TabsContent>
                <TabsContent value="utilization"><UtilizationTab /></TabsContent>
                <TabsContent value="budget"><BudgetTab /></TabsContent>
                <TabsContent value="billable"><BillableRatioTab /></TabsContent>
                <TabsContent value="revenue"><RevenueRecognitionTab /></TabsContent>
                <TabsContent value="client-ltv"><ClientLtvTab /></TabsContent>
                <TabsContent value="concentration"><ConcentrationTab /></TabsContent>
                <TabsContent value="service"><ServiceProfitabilityTab /></TabsContent>
                <TabsContent value="team-perf"><TeamPerformanceTab /></TabsContent>
                <TabsContent value="forecast"><ForecastingTab /></TabsContent>
                <TabsContent value="pipeline"><SalesPipelineTab /></TabsContent>
            </Tabs>
        </div>
    );
}

AnalyticsIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
