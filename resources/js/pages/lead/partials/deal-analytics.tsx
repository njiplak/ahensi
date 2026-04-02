import { useCallback, useEffect, useState } from 'react';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';

type Summary = {
    total_deals: number;
    won: number;
    lost: number;
    win_rate: number;
    avg_deal_size: number;
    total_won_value: number;
    total_lost_value: number;
    avg_time_to_close: number;
};

type FunnelItem = {
    stage: string;
    label: string;
    current_count: number;
    reached_count: number;
};

type WonBySource = {
    source: string;
    count: number;
    total_value: number;
};

type MonthlyTrend = {
    month: string;
    won: number;
    lost: number;
};

type ReasonBreakdown = {
    reason: string;
    label: string;
    count: number;
    total_value: number;
};

type LostLead = {
    id: number;
    company_name: string;
    estimated_value: number | null;
    source: string | null;
    lost_reason: string | null;
    reason_note: string | null;
    notes: string | null;
    created_at: string;
};

type DealData = {
    summary: Summary;
    funnel: FunnelItem[];
    won_by_source: WonBySource[];
    monthly_trend: MonthlyTrend[];
    lost_reason_breakdown: ReasonBreakdown[];
    won_reason_breakdown: ReasonBreakdown[];
    recent_lost: LostLead[];
};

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

const funnelColors = ['#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd', '#22c55e'];
const barColors = ['#22c55e', '#ef4444'];

export default function DealAnalytics() {
    const [data, setData] = useState<DealData | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchData = useCallback(async () => {
        setLoading(true);
        const res = await fetch('/backoffice/lead/deal-analytics', {
            headers: { Accept: 'application/json' },
        });
        if (res.ok) {
            setData(await res.json());
        }
        setLoading(false);
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    if (loading || !data) {
        return <p className="py-12 text-center text-sm text-muted-foreground">Loading deal analytics...</p>;
    }

    const { summary, funnel, won_by_source, monthly_trend, lost_reason_breakdown, won_reason_breakdown, recent_lost } = data;

    return (
        <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <SummaryCard
                    label="Win Rate"
                    value={`${summary.win_rate}%`}
                    sub={`${summary.won} won / ${summary.total_deals} closed`}
                    color={summary.win_rate >= 30 ? 'text-green-600' : summary.win_rate >= 15 ? 'text-orange-600' : 'text-red-600'}
                />
                <SummaryCard
                    label="Avg Deal Size"
                    value={formatCurrency(summary.avg_deal_size)}
                    sub="Won deals average"
                />
                <SummaryCard
                    label="Total Won Value"
                    value={formatCurrency(summary.total_won_value)}
                    sub={`${summary.won} deals`}
                    color="text-green-600"
                />
                <SummaryCard
                    label="Avg Time to Close"
                    value={`${summary.avg_time_to_close} days`}
                    sub="From lead creation to won"
                />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Pipeline Funnel */}
                <div className="rounded-xl border bg-card p-5 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold">Pipeline Conversion Funnel</h3>
                    <div className="space-y-3">
                        {funnel.map((item, idx) => {
                            const maxReached = funnel[0]?.reached_count || 1;
                            const width = maxReached > 0 ? (item.reached_count / maxReached) * 100 : 0;
                            return (
                                <div key={item.stage} className="flex items-center gap-3">
                                    <span className="w-28 text-right text-xs text-muted-foreground">{item.label}</span>
                                    <div className="flex-1">
                                        <div className="h-7 rounded" style={{ width: `${Math.max(width, 5)}%`, backgroundColor: funnelColors[idx] ?? '#94a3b8' }}>
                                            <span className="flex h-full items-center px-2 text-xs font-medium text-white">
                                                {item.reached_count}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Won by Source */}
                {won_by_source.length > 0 && (
                    <div className="rounded-xl border bg-card p-5 shadow-sm">
                        <h3 className="mb-4 text-sm font-semibold">Won Deals by Source</h3>
                        <ResponsiveContainer width="100%" height={200}>
                            <BarChart data={won_by_source} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis type="number" />
                                <YAxis dataKey="source" type="category" width={100} tick={{ fontSize: 12 }} />
                                <Tooltip formatter={(value: number) => [value, 'Deals']} />
                                <Bar dataKey="count" fill="#22c55e" radius={[0, 4, 4, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>

            {/* Monthly Won/Lost Trend */}
            {monthly_trend.length > 0 && (
                <div className="rounded-xl border bg-card p-5 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold">Monthly Won / Lost Trend</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={monthly_trend}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                            <YAxis allowDecimals={false} />
                            <Tooltip />
                            <Bar dataKey="won" name="Won" fill="#22c55e" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="lost" name="Lost" fill="#ef4444" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}

            {/* Win/Loss Reason Breakdown */}
            {(lost_reason_breakdown.length > 0 || won_reason_breakdown.length > 0) && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {lost_reason_breakdown.length > 0 && (
                        <div className="rounded-xl border bg-card p-5 shadow-sm">
                            <h3 className="mb-4 text-sm font-semibold">Why Deals Are Lost</h3>
                            <div className="space-y-2">
                                {lost_reason_breakdown.map((item) => {
                                    const maxCount = lost_reason_breakdown[0]?.count || 1;
                                    const width = (item.count / maxCount) * 100;
                                    return (
                                        <div key={item.reason} className="flex items-center gap-3">
                                            <span className="w-32 text-right text-xs text-muted-foreground">{item.label}</span>
                                            <div className="flex-1">
                                                <div
                                                    className="flex h-6 items-center rounded bg-red-100 px-2 text-xs font-medium text-red-700"
                                                    style={{ width: `${Math.max(width, 8)}%` }}
                                                >
                                                    {item.count}
                                                </div>
                                            </div>
                                            <span className="w-24 text-right text-xs tabular-nums text-muted-foreground">
                                                {formatCurrency(item.total_value)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                    {won_reason_breakdown.length > 0 && (
                        <div className="rounded-xl border bg-card p-5 shadow-sm">
                            <h3 className="mb-4 text-sm font-semibold">Why Deals Are Won</h3>
                            <div className="space-y-2">
                                {won_reason_breakdown.map((item) => {
                                    const maxCount = won_reason_breakdown[0]?.count || 1;
                                    const width = (item.count / maxCount) * 100;
                                    return (
                                        <div key={item.reason} className="flex items-center gap-3">
                                            <span className="w-32 text-right text-xs text-muted-foreground">{item.label}</span>
                                            <div className="flex-1">
                                                <div
                                                    className="flex h-6 items-center rounded bg-green-100 px-2 text-xs font-medium text-green-700"
                                                    style={{ width: `${Math.max(width, 8)}%` }}
                                                >
                                                    {item.count}
                                                </div>
                                            </div>
                                            <span className="w-24 text-right text-xs tabular-nums text-muted-foreground">
                                                {formatCurrency(item.total_value)}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Recent Lost Deals */}
            {recent_lost.length > 0 && (
                <div className="rounded-xl border bg-card p-5 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold">Recent Lost Deals</h3>
                    <div className="rounded-lg border">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/50 text-left text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-3">Company</th>
                                    <th className="px-4 py-3">Source</th>
                                    <th className="px-4 py-3 text-right">Est. Value</th>
                                    <th className="px-4 py-3">Reason</th>
                                    <th className="px-4 py-3">Note</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {recent_lost.slice(0, 10).map((lead) => (
                                    <tr key={lead.id}>
                                        <td className="px-4 py-2 font-medium">{lead.company_name}</td>
                                        <td className="px-4 py-2 capitalize text-muted-foreground">{lead.source?.replace('_', ' ') ?? '-'}</td>
                                        <td className="px-4 py-2 text-right">{lead.estimated_value ? formatCurrency(lead.estimated_value) : '-'}</td>
                                        <td className="px-4 py-2">
                                            {lead.lost_reason ? (
                                                <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium capitalize text-red-700 ring-1 ring-inset ring-red-600/10">
                                                    {lead.lost_reason.replace(/_/g, ' ')}
                                                </span>
                                            ) : '-'}
                                        </td>
                                        <td className="max-w-xs truncate px-4 py-2 text-muted-foreground">{lead.reason_note ?? lead.notes ?? '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
