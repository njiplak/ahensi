import { Loader2 } from 'lucide-react';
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
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

type SourceData = {
    source: string;
    label: string;
    total: number;
    total_value: number;
    avg_value: number;
    won: number;
    lost: number;
    active: number;
    conversion_rate: number;
};

type Summary = {
    total_leads: number;
    total_value: number;
    total_won: number;
    overall_conversion: number;
};

function formatIDR(amount: number): string {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

function conversionColor(rate: number): string {
    if (rate > 30) return 'text-green-600';
    if (rate > 10) return 'text-orange-600';
    return 'text-red-600';
}

const barColors = ['#6366f1', '#22c55e', '#f59e0b', '#3b82f6', '#8b5cf6', '#94a3b8'];

function SummaryCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
    return (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
            {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
        </div>
    );
}

export default function SourceAnalytics() {
    const [data, setData] = useState<SourceData[]>([]);
    const [summary, setSummary] = useState<Summary | null>(null);
    const [loading, setLoading] = useState(true);

    const reload = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch('/backoffice/lead/source-analytics');
            const json = await res.json();
            setData(json.data ?? []);
            setSummary(json.summary ?? null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        reload();
    }, [reload]);

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    const chartData = data.filter((d) => d.total > 0).map((d) => ({
        name: d.label,
        total: d.total,
        won: d.won,
        conversion_rate: d.conversion_rate,
    }));

    return (
        <div className="flex flex-col gap-4">
            {summary && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <SummaryCard label="Total Leads" value={String(summary.total_leads)} />
                    <SummaryCard label="Pipeline Value" value={formatIDR(summary.total_value)} />
                    <SummaryCard label="Won Deals" value={String(summary.total_won)} />
                    <SummaryCard label="Conversion Rate" value={`${summary.overall_conversion}%`} />
                </div>
            )}

            {chartData.length > 0 && (
                <div className="rounded-xl border bg-card p-4 shadow-sm">
                    <h3 className="mb-3 text-sm font-semibold">Leads by Source</h3>
                    <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                            <XAxis type="number" allowDecimals={false} />
                            <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 12 }} />
                            <Tooltip
                                formatter={(value: number, name: string) => [value, name === 'total' ? 'Total' : 'Won']}
                                contentStyle={{ fontSize: 12 }}
                            />
                            <Bar dataKey="total" name="Total" radius={[0, 4, 4, 0]}>
                                {chartData.map((_, i) => (
                                    <Cell key={i} fill={barColors[i % barColors.length]} fillOpacity={0.3} />
                                ))}
                            </Bar>
                            <Bar dataKey="won" name="Won" radius={[0, 4, 4, 0]}>
                                {chartData.map((_, i) => (
                                    <Cell key={i} fill={barColors[i % barColors.length]} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            )}

            <div className="rounded-xl border bg-card shadow-sm">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Source</TableHead>
                            <TableHead className="text-right">Total</TableHead>
                            <TableHead className="text-right">Active</TableHead>
                            <TableHead className="text-right">Won</TableHead>
                            <TableHead className="text-right">Lost</TableHead>
                            <TableHead className="text-right">Total Value</TableHead>
                            <TableHead className="text-right">Avg Value</TableHead>
                            <TableHead className="text-right">Conversion</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {data.map((row) => (
                            <TableRow key={row.source}>
                                <TableCell className="font-medium">{row.label}</TableCell>
                                <TableCell className="text-right tabular-nums">{row.total}</TableCell>
                                <TableCell className="text-right tabular-nums">{row.active}</TableCell>
                                <TableCell className="text-right tabular-nums text-green-600">{row.won}</TableCell>
                                <TableCell className="text-right tabular-nums text-red-600">{row.lost}</TableCell>
                                <TableCell className="text-right tabular-nums">{row.total_value > 0 ? formatIDR(row.total_value) : '-'}</TableCell>
                                <TableCell className="text-right tabular-nums">{row.avg_value > 0 ? formatIDR(row.avg_value) : '-'}</TableCell>
                                <TableCell className={`text-right tabular-nums font-medium ${row.total > 0 ? conversionColor(row.conversion_rate) : ''}`}>
                                    {row.total > 0 ? `${row.conversion_rate}%` : '-'}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
