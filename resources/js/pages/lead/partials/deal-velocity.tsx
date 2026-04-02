import { router } from '@inertiajs/react';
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
import { show } from '@/routes/backoffice/lead';
import { formatCurrency } from '@/types/lead';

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

type VelocityData = {
    velocity: VelocityStage[];
    total_avg_cycle: number;
    bottlenecks: Bottleneck[];
};

function SummaryCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
    return (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
            {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
        </div>
    );
}

export default function DealVelocity() {
    const [data, setData] = useState<VelocityData | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchData = useCallback(async () => {
        setLoading(true);
        const res = await fetch('/backoffice/lead/deal-velocity', { headers: { Accept: 'application/json' } });
        if (res.ok) setData(await res.json());
        setLoading(false);
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    if (loading || !data) {
        return <p className="py-12 text-center text-sm text-muted-foreground">Loading deal velocity...</p>;
    }

    const { velocity, total_avg_cycle, bottlenecks } = data;
    const longestStage = velocity.reduce((max, v) => v.avg_days > max.avg_days ? v : max, velocity[0]);

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <SummaryCard
                    label="Avg Deal Cycle"
                    value={`${total_avg_cycle} days`}
                    sub="From inquiry to won"
                />
                <SummaryCard
                    label="Slowest Stage"
                    value={longestStage?.label ?? '-'}
                    sub={longestStage ? `${longestStage.avg_days} days avg` : undefined}
                />
                <SummaryCard
                    label="Bottlenecked Leads"
                    value={String(bottlenecks.length)}
                    sub="Above avg time in stage"
                />
                <SummaryCard
                    label="Data Points"
                    value={String(velocity.reduce((sum, v) => sum + v.count, 0))}
                    sub="Stage transitions analyzed"
                />
            </div>

            {/* Velocity Chart */}
            <div className="rounded-xl border bg-card p-5 shadow-sm">
                <h3 className="mb-4 text-sm font-semibold">Average Days per Stage</h3>
                <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={velocity}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                        <YAxis label={{ value: 'Days', angle: -90, position: 'insideLeft', style: { fontSize: 12 } }} />
                        <Tooltip
                            formatter={(value: number, name: string) => [
                                `${value} days`,
                                name === 'avg_days' ? 'Average' : 'Median',
                            ]}
                        />
                        <Bar dataKey="avg_days" name="Average" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="median_days" name="Median" fill="#93c5fd" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>

                <div className="mt-4 rounded-lg border">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b bg-muted/50 text-left text-xs font-medium text-muted-foreground">
                                <th className="px-4 py-2">Stage</th>
                                <th className="px-4 py-2 text-center">Avg Days</th>
                                <th className="px-4 py-2 text-center">Median Days</th>
                                <th className="px-4 py-2 text-center">Transitions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {velocity.map((v) => (
                                <tr key={v.stage}>
                                    <td className="px-4 py-2 font-medium">{v.label}</td>
                                    <td className="px-4 py-2 text-center tabular-nums">{v.avg_days}</td>
                                    <td className="px-4 py-2 text-center tabular-nums">{v.median_days}</td>
                                    <td className="px-4 py-2 text-center">{v.count}</td>
                                </tr>
                            ))}
                            <tr className="bg-muted/30 font-semibold">
                                <td className="px-4 py-2">Total Cycle</td>
                                <td className="px-4 py-2 text-center tabular-nums">{total_avg_cycle}</td>
                                <td className="px-4 py-2 text-center">-</td>
                                <td className="px-4 py-2 text-center">-</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Bottlenecks */}
            {bottlenecks.length > 0 && (
                <div className="rounded-xl border bg-card p-5 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold">Bottlenecked Leads</h3>
                    <p className="mb-3 text-xs text-muted-foreground">Leads spending more time in their current stage than average</p>
                    <div className="rounded-lg border">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b bg-muted/50 text-left text-xs font-medium text-muted-foreground">
                                    <th className="px-4 py-2">Company</th>
                                    <th className="px-4 py-2">Stage</th>
                                    <th className="px-4 py-2 text-center">Days</th>
                                    <th className="px-4 py-2 text-right">Est. Value</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {bottlenecks.map((b) => (
                                    <tr
                                        key={b.id}
                                        className="cursor-pointer hover:bg-muted/50"
                                        onClick={() => router.visit(show(b.id).url)}
                                    >
                                        <td className="px-4 py-2 font-medium">{b.company_name}</td>
                                        <td className="px-4 py-2 capitalize text-muted-foreground">{b.status.replace('_', ' ')}</td>
                                        <td className="px-4 py-2 text-center">
                                            <span className="rounded bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-700">{b.days_in_stage}d</span>
                                        </td>
                                        <td className="px-4 py-2 text-right tabular-nums">
                                            {b.estimated_value ? formatCurrency(Number(b.estimated_value), b.currency) : '-'}
                                        </td>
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
