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
import { formatCurrency } from '@/types/lead';

type PipelineStage = {
    stage: string;
    count: number;
    raw_value: number;
    weight: number;
    weighted_value: number;
};

type ForecastData = {
    summary: {
        total_forecast: number;
        weighted_pipeline: number;
        raw_pipeline: number;
        retainer_revenue: number;
        scheduled_milestones: number;
        recurring_revenue: number;
        historical_win_rate: number;
    };
    pipeline_by_stage: PipelineStage[];
};

function SummaryCard({ label, value, sub, color }: { label: string; value: string; sub?: string; color?: string }) {
    return (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className={`mt-1 text-2xl font-semibold tabular-nums ${color ?? ''}`}>{value}</p>
            {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
        </div>
    );
}

function RevenueBreakdownRow({ label, value, percent }: { label: string; value: number; percent: number }) {
    return (
        <div className="flex items-center gap-3">
            <span className="w-40 text-sm text-muted-foreground">{label}</span>
            <div className="flex-1">
                <div className="h-6 rounded bg-muted">
                    <div
                        className="flex h-full items-center rounded bg-primary/20 px-2 text-xs font-medium"
                        style={{ width: `${Math.max(percent, 3)}%` }}
                    >
                        {percent > 10 ? formatCurrency(value) : ''}
                    </div>
                </div>
            </div>
            <span className="w-28 text-right text-sm font-medium tabular-nums">{formatCurrency(value)}</span>
        </div>
    );
}

const stageColors: Record<string, string> = {
    Inquiry: '#94a3b8',
    Qualified: '#3b82f6',
    'Proposal Sent': '#8b5cf6',
    Negotiating: '#eab308',
};

export default function SalesForecast() {
    const [data, setData] = useState<ForecastData | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchData = useCallback(async () => {
        setLoading(true);
        const res = await fetch('/backoffice/analytics/revenue-forecasting', {
            headers: { Accept: 'application/json' },
        });
        if (res.ok) {
            setData(await res.json());
        }
        setLoading(false);
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    if (loading || !data) {
        return <p className="py-12 text-center text-sm text-muted-foreground">Loading forecast...</p>;
    }

    const { summary, pipeline_by_stage } = data;

    const total = summary.total_forecast || 1;
    const breakdown = [
        { label: 'Weighted Pipeline', value: summary.weighted_pipeline },
        { label: 'Retainer Revenue (3mo)', value: summary.retainer_revenue },
        { label: 'Scheduled Milestones', value: summary.scheduled_milestones },
        { label: 'Recurring Invoices (3mo)', value: summary.recurring_revenue },
    ];

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <SummaryCard
                    label="Total Forecast"
                    value={formatCurrency(summary.total_forecast)}
                    sub="Next 90 days"
                    color="text-green-600"
                />
                <SummaryCard
                    label="Pipeline Value"
                    value={formatCurrency(summary.raw_pipeline)}
                    sub={`Weighted: ${formatCurrency(summary.weighted_pipeline)}`}
                />
                <SummaryCard
                    label="Historical Win Rate"
                    value={`${summary.historical_win_rate}%`}
                    sub="Won / Closed deals"
                    color={summary.historical_win_rate >= 30 ? 'text-green-600' : summary.historical_win_rate >= 15 ? 'text-orange-600' : 'text-red-600'}
                />
                <SummaryCard
                    label="Contracted Revenue"
                    value={formatCurrency(summary.retainer_revenue + summary.recurring_revenue)}
                    sub="Retainers + Recurring"
                />
            </div>

            {/* Revenue Breakdown */}
            <div className="rounded-xl border bg-card p-5 shadow-sm">
                <h3 className="mb-4 text-sm font-semibold">Revenue Breakdown (90 days)</h3>
                <div className="space-y-3">
                    {breakdown.map((item) => (
                        <RevenueBreakdownRow
                            key={item.label}
                            label={item.label}
                            value={item.value}
                            percent={(item.value / total) * 100}
                        />
                    ))}
                </div>
                <div className="mt-3 flex items-center justify-between border-t pt-3">
                    <span className="text-sm font-semibold">Total</span>
                    <span className="text-sm font-semibold tabular-nums">{formatCurrency(summary.total_forecast)}</span>
                </div>
            </div>

            {/* Pipeline by Stage */}
            {pipeline_by_stage.length > 0 && (
                <div className="rounded-xl border bg-card p-5 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold">Pipeline Value by Stage</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={pipeline_by_stage}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="stage" tick={{ fontSize: 12 }} />
                            <YAxis
                                tickFormatter={(v: number) => {
                                    if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1)}B`;
                                    if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
                                    if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K`;
                                    return v.toString();
                                }}
                            />
                            <Tooltip
                                formatter={(value: number, name: string) => [
                                    formatCurrency(value),
                                    name === 'raw_value' ? 'Raw Value' : 'Weighted Value',
                                ]}
                            />
                            <Bar dataKey="raw_value" name="Raw Value" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="weighted_value" name="Weighted Value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>

                    <div className="mt-4 rounded-lg border">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/50 text-left text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-2">Stage</th>
                                    <th className="px-4 py-2 text-center">Leads</th>
                                    <th className="px-4 py-2 text-right">Raw Value</th>
                                    <th className="px-4 py-2 text-center">Weight</th>
                                    <th className="px-4 py-2 text-right">Weighted Value</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {pipeline_by_stage.map((stage) => (
                                    <tr key={stage.stage}>
                                        <td className="px-4 py-2 font-medium">{stage.stage}</td>
                                        <td className="px-4 py-2 text-center">{stage.count}</td>
                                        <td className="px-4 py-2 text-right tabular-nums">{formatCurrency(stage.raw_value)}</td>
                                        <td className="px-4 py-2 text-center">{(stage.weight * 100).toFixed(0)}%</td>
                                        <td className="px-4 py-2 text-right tabular-nums">{formatCurrency(stage.weighted_value)}</td>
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
