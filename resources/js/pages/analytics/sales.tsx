import { router } from '@inertiajs/react';
import {
    Activity,
    BarChart3,
    Clock,
    Loader2,
    Target,
    TrendingDown,
    TrendingUp,
    Trophy,
    Zap,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { show as showLead } from '@/routes/backoffice/lead';

// ─── Types ──────────────────────────────────────────────────────

type KPIs = {
    win_rate: number;
    avg_deal_size: number;
    total_won_value: number;
    avg_cycle_days: number;
    pipeline_value: number;
    coverage_ratio: number | null;
    proposal_acceptance_rate: number | null;
    quarter_won: number;
    monthly_goal: number;
    currency: string;
    activities_this_week: number;
    avg_response_hours: number | null;
    total_won: number;
    total_lost: number;
};

type ForecastStage = {
    stage: string;
    status: string;
    count: number;
    raw_value: number;
    weight: number;
    weighted_value: number;
};

type Forecast = {
    total_forecast: number;
    weighted_pipeline: number;
    raw_pipeline: number;
    retainer_revenue: number;
    scheduled_milestones: number;
    recurring_revenue: number;
    pipeline_by_stage: ForecastStage[];
};

type FunnelItem = {
    stage: string;
    label: string;
    current: number;
    reached: number;
    conversion_pct: number;
};

type MonthlyTrend = {
    month: string;
    won: number;
    lost: number;
    won_value: number;
};

type VelocityStage = {
    stage: string;
    label: string;
    avg_days: number;
    median_days: number;
    count: number;
};

type Bottleneck = {
    id: number;
    company_name: string;
    status: string;
    days_in_stage: number;
    estimated_value: number | null;
    currency: string;
};

type Velocity = {
    stages: VelocityStage[];
    total_avg_cycle: number;
    bottlenecks: Bottleneck[];
};

type SourceROI = {
    source: string;
    total: number;
    won: number;
    lost: number;
    active: number;
    won_value: number;
    conversion_rate: number;
    avg_deal_size: number;
};

type ReasonItem = {
    reason: string;
    label: string;
    count: number;
    total_value: number;
};

type LostLead = {
    id: number;
    company_name: string;
    estimated_value: number | null;
    currency: string;
    source: string | null;
    lost_reason: string | null;
    reason_note: string | null;
    created_at: string;
};

type SalesData = {
    kpis: KPIs;
    forecast: Forecast;
    funnel: FunnelItem[];
    monthly_trend: MonthlyTrend[];
    velocity: Velocity;
    source_roi: SourceROI[];
    win_reasons: ReasonItem[];
    loss_reasons: ReasonItem[];
    recent_lost: LostLead[];
};

// ─── Helpers ────────────────────────────────────────────────────

function fmt(amount: number, currency = 'IDR'): string {
    return new Intl.NumberFormat(currency === 'IDR' ? 'id-ID' : 'en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
    return <div className={`rounded-xl border bg-card p-5 shadow-sm ${className}`}>{children}</div>;
}

function StatCard({ label, value, sub, color, icon: Icon }: { label: string; value: string; sub?: string; color?: string; icon?: typeof Trophy }) {
    return (
        <Card>
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className={`mt-1 text-xl font-semibold tabular-nums ${color ?? ''}`}>{value}</p>
                    {sub && <p className="mt-0.5 text-[11px] text-muted-foreground">{sub}</p>}
                </div>
                {Icon && <Icon className="size-4 text-muted-foreground" />}
            </div>
        </Card>
    );
}

function SectionTitle({ icon: Icon, title }: { icon: typeof Trophy; title: string }) {
    return (
        <div className="flex items-center gap-2">
            <Icon className="size-4" />
            <h2 className="text-sm font-semibold">{title}</h2>
        </div>
    );
}

const FILL_PRIMARY = 'var(--foreground)';
const FILL_MUTED = 'var(--muted-foreground)';

// ─── Page ───────────────────────────────────────────────────────

export default function SalesAnalytics() {
    const [data, setData] = useState<SalesData | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchData = useCallback(async () => {
        try {
            const res = await fetch('/backoffice/analytics/sales/data', { headers: { Accept: 'application/json' } });
            if (res.ok) setData(await res.json());
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    if (loading || !data) {
        return (
            <div className="flex items-center justify-center py-24">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    const { kpis, forecast, funnel, monthly_trend, velocity, source_roi, win_reasons, loss_reasons, recent_lost } = data;
    const c = kpis.currency;

    return (
        <div className="flex flex-col gap-6">
            <div>
                <h1 className="text-xl font-semibold">Sales Analytics</h1>
                <p className="text-sm text-muted-foreground">Performance metrics, pipeline analysis, and revenue forecasting.</p>
            </div>

            {/* ── KPI Cards ── */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                <StatCard
                    label="Win Rate"
                    value={`${kpis.win_rate}%`}
                    sub={`${kpis.total_won} won / ${kpis.total_won + kpis.total_lost} closed`}
                    icon={Trophy}
                />
                <StatCard
                    label="Avg Deal Size"
                    value={fmt(kpis.avg_deal_size, c)}
                    sub="Won deals average"
                    icon={Target}
                />
                <StatCard
                    label="Avg Sales Cycle"
                    value={`${kpis.avg_cycle_days}d`}
                    sub="Inquiry to won"
                    icon={Clock}
                />
                <StatCard
                    label="Pipeline Coverage"
                    value={kpis.coverage_ratio != null ? `${kpis.coverage_ratio}x` : '—'}
                    sub={kpis.coverage_ratio != null ? (kpis.coverage_ratio >= 3 ? 'Healthy (3x+)' : 'Low — need more pipeline') : 'Set monthly goal first'}
                    icon={BarChart3}
                />
                <StatCard
                    label="Proposal Win Rate"
                    value={kpis.proposal_acceptance_rate != null ? `${kpis.proposal_acceptance_rate}%` : '—'}
                    sub="Last 90 days"
                    icon={TrendingUp}
                />
                <StatCard
                    label="Activities/Week"
                    value={String(kpis.activities_this_week)}
                    sub={kpis.avg_response_hours != null ? `Avg response: ${kpis.avg_response_hours}h` : undefined}
                    icon={Activity}
                />
            </div>

            {/* ── Revenue Forecast ── */}
            <Card>
                <SectionTitle icon={TrendingUp} title="Revenue Forecast (90 days)" />
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                    <div className="rounded-lg border bg-muted/50 p-3">
                        <p className="text-lg font-bold tabular-nums">{fmt(forecast.total_forecast, c)}</p>
                        <p className="text-[10px] text-muted-foreground">Total Forecast</p>
                    </div>
                    <div className="rounded-lg border p-3">
                        <p className="text-sm font-semibold tabular-nums">{fmt(forecast.weighted_pipeline, c)}</p>
                        <p className="text-[10px] text-muted-foreground">Weighted Pipeline</p>
                    </div>
                    <div className="rounded-lg border p-3">
                        <p className="text-sm font-semibold tabular-nums">{fmt(forecast.retainer_revenue, c)}</p>
                        <p className="text-[10px] text-muted-foreground">Retainer (3mo)</p>
                    </div>
                    <div className="rounded-lg border p-3">
                        <p className="text-sm font-semibold tabular-nums">{fmt(forecast.scheduled_milestones, c)}</p>
                        <p className="text-[10px] text-muted-foreground">Milestones</p>
                    </div>
                    <div className="rounded-lg border p-3">
                        <p className="text-sm font-semibold tabular-nums">{fmt(forecast.recurring_revenue, c)}</p>
                        <p className="text-[10px] text-muted-foreground">Recurring (3mo)</p>
                    </div>
                </div>
                {forecast.pipeline_by_stage.length > 0 && (
                    <div className="mt-4">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Stage</TableHead>
                                    <TableHead className="text-right">Deals</TableHead>
                                    <TableHead className="text-right">Raw Value</TableHead>
                                    <TableHead className="text-right">Weight</TableHead>
                                    <TableHead className="text-right">Weighted</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {forecast.pipeline_by_stage.map((s) => (
                                    <TableRow key={s.status}>
                                        <TableCell className="font-medium">{s.stage}</TableCell>
                                        <TableCell className="text-right tabular-nums">{s.count}</TableCell>
                                        <TableCell className="text-right tabular-nums">{fmt(s.raw_value, c)}</TableCell>
                                        <TableCell className="text-right tabular-nums">{(s.weight * 100).toFixed(0)}%</TableCell>
                                        <TableCell className="text-right tabular-nums font-medium">{fmt(s.weighted_value, c)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </Card>

            {/* ── Funnel + Monthly Trend ── */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Conversion Funnel */}
                <Card>
                    <SectionTitle icon={BarChart3} title="Conversion Funnel" />
                    <div className="mt-4 space-y-3">
                        {funnel.map((item) => {
                            const maxReached = funnel[0]?.reached || 1;
                            const width = maxReached > 0 ? (item.reached / maxReached) * 100 : 0;
                            return (
                                <div key={item.stage} className="flex items-center gap-3">
                                    <span className="w-28 text-right text-xs text-muted-foreground">{item.label}</span>
                                    <div className="flex-1">
                                        <div
                                            className="flex h-7 items-center rounded bg-primary px-2 text-xs font-medium text-primary-foreground"
                                            style={{ width: `${Math.max(width, 5)}%` }}
                                        >
                                            {item.reached} ({item.conversion_pct}%)
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Card>

                {/* Monthly Won/Lost Trend */}
                <Card>
                    <SectionTitle icon={TrendingUp} title="Monthly Won / Lost Trend" />
                    {monthly_trend.length > 0 ? (
                        <div className="mt-4">
                            <ResponsiveContainer width="100%" height={220}>
                                <BarChart data={monthly_trend}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: FILL_MUTED }} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: FILL_MUTED }} />
                                    <Tooltip />
                                    <Bar dataKey="won" name="Won" fill={FILL_PRIMARY} radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="lost" name="Lost" fill={FILL_MUTED} radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                            <div className="mt-3">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Month</TableHead>
                                            <TableHead className="text-right">Won</TableHead>
                                            <TableHead className="text-right">Lost</TableHead>
                                            <TableHead className="text-right">Won Value</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {monthly_trend.map((m) => (
                                            <TableRow key={m.month}>
                                                <TableCell className="font-medium">{m.month}</TableCell>
                                                <TableCell className="text-right tabular-nums font-medium">{m.won}</TableCell>
                                                <TableCell className="text-right tabular-nums text-muted-foreground">{m.lost}</TableCell>
                                                <TableCell className="text-right tabular-nums">{fmt(m.won_value, c)}</TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    ) : (
                        <p className="mt-4 py-8 text-center text-sm text-muted-foreground">No trend data yet.</p>
                    )}
                </Card>
            </div>

            {/* ── Deal Velocity ── */}
            <Card>
                <SectionTitle icon={Zap} title="Deal Velocity" />
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border p-3">
                        <p className="text-lg font-bold tabular-nums">{velocity.total_avg_cycle}d</p>
                        <p className="text-[10px] text-muted-foreground">Avg Deal Cycle</p>
                    </div>
                    <div className="rounded-lg border p-3">
                        <p className="text-lg font-bold tabular-nums">
                            {velocity.stages.reduce((max, s) => s.avg_days > max.avg_days ? s : max, velocity.stages[0])?.label ?? '—'}
                        </p>
                        <p className="text-[10px] text-muted-foreground">Slowest Stage</p>
                    </div>
                    <div className="rounded-lg border p-3">
                        <p className="text-lg font-bold tabular-nums">{velocity.bottlenecks.length}</p>
                        <p className="text-[10px] text-muted-foreground">Bottlenecked Leads</p>
                    </div>
                </div>
                {velocity.stages.some((s) => s.count > 0) && (
                    <div className="mt-4">
                        <ResponsiveContainer width="100%" height={200}>
                            <BarChart data={velocity.stages}>
                                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                                <XAxis dataKey="label" tick={{ fontSize: 11, fill: FILL_MUTED }} />
                                <YAxis label={{ value: 'Days', angle: -90, position: 'insideLeft', style: { fontSize: 11, fill: FILL_MUTED } }} tick={{ fontSize: 11, fill: FILL_MUTED }} />
                                <Tooltip formatter={(v: number, name: string) => [`${v}d`, name === 'avg_days' ? 'Average' : 'Median']} />
                                <Bar dataKey="avg_days" name="Average" fill={FILL_PRIMARY} radius={[4, 4, 0, 0]} />
                                <Bar dataKey="median_days" name="Median" fill={FILL_MUTED} radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
                {velocity.bottlenecks.length > 0 && (
                    <div className="mt-4">
                        <p className="mb-2 text-xs font-medium text-muted-foreground">Bottlenecked Leads (above avg time in stage)</p>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Company</TableHead>
                                    <TableHead>Stage</TableHead>
                                    <TableHead className="text-center">Days</TableHead>
                                    <TableHead className="text-right">Est. Value</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {velocity.bottlenecks.map((b) => (
                                    <TableRow key={b.id} className="cursor-pointer hover:bg-muted/50" onClick={() => router.visit(showLead(b.id).url)}>
                                        <TableCell className="font-medium">{b.company_name}</TableCell>
                                        <TableCell className="capitalize text-muted-foreground">{b.status.replace('_', ' ')}</TableCell>
                                        <TableCell className="text-center">
                                            <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-medium">{b.days_in_stage}d</span>
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">{b.estimated_value ? fmt(Number(b.estimated_value), b.currency) : '—'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </Card>

            {/* ── Source ROI ── */}
            {source_roi.length > 0 && (
                <Card>
                    <SectionTitle icon={Target} title="Lead Source ROI" />
                    <div className="mt-4">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Source</TableHead>
                                    <TableHead className="text-right">Total</TableHead>
                                    <TableHead className="text-right">Active</TableHead>
                                    <TableHead className="text-right">Won</TableHead>
                                    <TableHead className="text-right">Lost</TableHead>
                                    <TableHead className="text-right">Conv %</TableHead>
                                    <TableHead className="text-right">Won Value</TableHead>
                                    <TableHead className="text-right">Avg Deal</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {source_roi.map((s) => (
                                    <TableRow key={s.source}>
                                        <TableCell className="font-medium">{s.source}</TableCell>
                                        <TableCell className="text-right tabular-nums">{s.total}</TableCell>
                                        <TableCell className="text-right tabular-nums">{s.active}</TableCell>
                                        <TableCell className="text-right tabular-nums font-medium">{s.won}</TableCell>
                                        <TableCell className="text-right tabular-nums text-muted-foreground">{s.lost}</TableCell>
                                        <TableCell className="text-right tabular-nums font-medium">
                                            {s.conversion_rate}%
                                        </TableCell>
                                        <TableCell className="text-right tabular-nums">{fmt(s.won_value, c)}</TableCell>
                                        <TableCell className="text-right tabular-nums">{s.avg_deal_size > 0 ? fmt(s.avg_deal_size, c) : '—'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </Card>
            )}

            {/* ── Win/Loss Reasons ── */}
            {(win_reasons.length > 0 || loss_reasons.length > 0) && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                    {win_reasons.length > 0 && (
                        <Card>
                            <SectionTitle icon={Trophy} title="Why Deals Are Won" />
                            <div className="mt-4 space-y-2">
                                {win_reasons.map((item) => {
                                    const maxCount = win_reasons[0]?.count || 1;
                                    const width = (item.count / maxCount) * 100;
                                    return (
                                        <div key={item.reason} className="flex items-center gap-3">
                                            <span className="w-32 text-right text-xs text-muted-foreground">{item.label}</span>
                                            <div className="flex-1">
                                                <div
                                                    className="flex h-6 items-center rounded bg-primary px-2 text-xs font-medium text-primary-foreground"
                                                    style={{ width: `${Math.max(width, 8)}%` }}
                                                >
                                                    {item.count}
                                                </div>
                                            </div>
                                            <span className="w-24 text-right text-xs tabular-nums text-muted-foreground">{fmt(item.total_value, c)}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </Card>
                    )}
                    {loss_reasons.length > 0 && (
                        <Card>
                            <SectionTitle icon={TrendingDown} title="Why Deals Are Lost" />
                            <div className="mt-4 space-y-2">
                                {loss_reasons.map((item) => {
                                    const maxCount = loss_reasons[0]?.count || 1;
                                    const width = (item.count / maxCount) * 100;
                                    return (
                                        <div key={item.reason} className="flex items-center gap-3">
                                            <span className="w-32 text-right text-xs text-muted-foreground">{item.label}</span>
                                            <div className="flex-1">
                                                <div
                                                    className="flex h-6 items-center rounded bg-muted px-2 text-xs font-medium"
                                                    style={{ width: `${Math.max(width, 8)}%` }}
                                                >
                                                    {item.count}
                                                </div>
                                            </div>
                                            <span className="w-24 text-right text-xs tabular-nums text-muted-foreground">{fmt(item.total_value, c)}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </Card>
                    )}
                </div>
            )}

            {/* ── Recent Lost Deals ── */}
            {recent_lost.length > 0 && (
                <Card>
                    <SectionTitle icon={TrendingDown} title="Recent Lost Deals" />
                    <div className="mt-4">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Company</TableHead>
                                    <TableHead>Source</TableHead>
                                    <TableHead className="text-right">Est. Value</TableHead>
                                    <TableHead>Reason</TableHead>
                                    <TableHead>Note</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recent_lost.map((lead) => (
                                    <TableRow key={lead.id} className="cursor-pointer hover:bg-muted/50" onClick={() => router.visit(showLead(lead.id).url)}>
                                        <TableCell className="font-medium">{lead.company_name}</TableCell>
                                        <TableCell className="capitalize text-muted-foreground">{lead.source?.replace('_', ' ') ?? '—'}</TableCell>
                                        <TableCell className="text-right tabular-nums">
                                            {lead.estimated_value ? fmt(Number(lead.estimated_value), lead.currency) : '—'}
                                        </TableCell>
                                        <TableCell>
                                            {lead.lost_reason ? (
                                                <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ring-border">
                                                    {lead.lost_reason.replace(/_/g, ' ')}
                                                </span>
                                            ) : '—'}
                                        </TableCell>
                                        <TableCell className="max-w-xs truncate text-muted-foreground">{lead.reason_note ?? '—'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </Card>
            )}
        </div>
    );
}

SalesAnalytics.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
