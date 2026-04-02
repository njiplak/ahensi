import { Check, Lock, Plus, Trash, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { jsonHeaders } from '@/lib/csrf';
import type { Project } from '@/types/project';

type RetainerPeriodData = {
    id: number;
    period_start: string;
    period_end: string;
    hours_bank: number;
    hours_rollover: number;
    total_available: number;
    hours_used: number;
    remaining: number;
    utilization_pct: number;
    status: string;
    notes: string | null;
    created_at: string;
};

function formatCurrency(amount: number | null): string {
    if (amount === null || amount === undefined) return '-';
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

function formatMonth(date: string): string {
    return new Date(date).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

function utilizationColor(pct: number): string {
    if (pct > 100) return 'text-red-600';
    if (pct > 80) return 'text-orange-600';
    return 'text-green-600';
}

function utilizationBg(pct: number): string {
    if (pct > 100) return 'bg-red-500';
    if (pct > 80) return 'bg-orange-500';
    return 'bg-green-500';
}

export default function RetainerTab({ project }: { project: Project }) {
    const [periods, setPeriods] = useState<RetainerPeriodData[]>([]);
    const [loading, setLoading] = useState(true);
    const [newMonth, setNewMonth] = useState('');

    const fetchPeriods = useCallback(async () => {
        setLoading(true);
        const res = await fetch(`/backoffice/project/${project.id}/retainer-period`, {
            headers: { Accept: 'application/json' },
        });
        if (res.ok) {
            const data = await res.json();
            setPeriods(data.items);
        }
        setLoading(false);
    }, [project.id]);

    useEffect(() => { fetchPeriods(); }, [fetchPeriods]);

    const handleCreate = async () => {
        if (!newMonth) return;
        const res = await fetch(`/backoffice/project/${project.id}/retainer-period`, {
            method: 'POST',
            headers: jsonHeaders(),
            body: JSON.stringify({ period_start: newMonth + '-01' }),
        });
        if (res.ok) {
            toast.success('Period created');
            setNewMonth('');
            fetchPeriods();
        } else {
            const body = await res.json().catch(() => ({}));
            toast.error(body.message ?? 'Failed to create period');
        }
    };

    const handleClose = async (periodId: number) => {
        const res = await fetch(`/backoffice/project/${project.id}/retainer-period/${periodId}/close`, {
            method: 'POST',
            headers: jsonHeaders(),
        });
        if (res.ok) {
            toast.success('Period closed');
            fetchPeriods();
        }
    };

    const handleDelete = async (periodId: number) => {
        const res = await fetch(`/backoffice/project/${project.id}/retainer-period/${periodId}`, {
            method: 'DELETE',
            headers: jsonHeaders(),
        });
        if (res.ok) {
            toast.success('Period deleted');
            fetchPeriods();
        }
    };

    return (
        <div className="space-y-6">
            {/* Retainer Config Summary */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl border bg-card p-4 shadow-sm">
                    <p className="text-sm text-muted-foreground">Monthly Amount</p>
                    <p className="mt-1 text-xl font-semibold">{formatCurrency(project.retainer_monthly_amount)}</p>
                </div>
                <div className="rounded-xl border bg-card p-4 shadow-sm">
                    <p className="text-sm text-muted-foreground">Hours Bank / Month</p>
                    <p className="mt-1 text-xl font-semibold">{project.retainer_hours_bank ?? 0}h</p>
                </div>
                <div className="rounded-xl border bg-card p-4 shadow-sm">
                    <p className="text-sm text-muted-foreground">Rollover</p>
                    <p className="mt-1 text-xl font-semibold">
                        {project.retainer_rollover_enabled ? 'Enabled' : 'Disabled'}
                    </p>
                    {project.retainer_rollover_enabled && project.retainer_max_rollover_hours && (
                        <p className="text-xs text-muted-foreground">Max {project.retainer_max_rollover_hours}h</p>
                    )}
                </div>
                <div className="rounded-xl border bg-card p-4 shadow-sm">
                    <p className="text-sm text-muted-foreground">Total Periods</p>
                    <p className="mt-1 text-xl font-semibold">{periods.length}</p>
                </div>
            </div>

            {/* Add Period */}
            <div className="flex items-end gap-3">
                <div className="flex flex-col gap-1.5">
                    <Label className="text-sm">New Period</Label>
                    <Input
                        type="month"
                        value={newMonth}
                        onChange={(e) => setNewMonth(e.target.value)}
                        className="w-48"
                    />
                </div>
                <Button size="sm" onClick={handleCreate} disabled={!newMonth}>
                    <Plus className="size-3.5" /> Add Period
                </Button>
            </div>

            {/* Periods Table */}
            {loading ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Loading...</p>
            ) : periods.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">No retainer periods yet. Add one above.</p>
            ) : (
                <div className="rounded-lg border">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b bg-muted/50 text-left text-xs font-medium text-muted-foreground">
                                <th className="px-4 py-3">Period</th>
                                <th className="px-4 py-3 text-right">Bank</th>
                                <th className="px-4 py-3 text-right">Rollover</th>
                                <th className="px-4 py-3 text-right">Available</th>
                                <th className="px-4 py-3 text-right">Used</th>
                                <th className="px-4 py-3 text-right">Remaining</th>
                                <th className="px-4 py-3">Utilization</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {periods.map((period) => (
                                <tr key={period.id}>
                                    <td className="px-4 py-3 font-medium">{formatMonth(period.period_start)}</td>
                                    <td className="px-4 py-3 text-right">{period.hours_bank}h</td>
                                    <td className="px-4 py-3 text-right">
                                        {period.hours_rollover > 0 ? `+${period.hours_rollover}h` : '-'}
                                    </td>
                                    <td className="px-4 py-3 text-right font-medium">{period.total_available}h</td>
                                    <td className="px-4 py-3 text-right">{period.hours_used}h</td>
                                    <td className={`px-4 py-3 text-right font-medium ${period.remaining < 0 ? 'text-red-600' : ''}`}>
                                        {period.remaining}h
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <div className="h-2 w-16 rounded-full bg-muted">
                                                <div
                                                    className={`h-2 rounded-full ${utilizationBg(period.utilization_pct)}`}
                                                    style={{ width: `${Math.min(100, period.utilization_pct)}%` }}
                                                />
                                            </div>
                                            <span className={`text-xs font-medium ${utilizationColor(period.utilization_pct)}`}>
                                                {period.utilization_pct}%
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <Badge variant={period.status === 'active' ? 'default' : 'secondary'}>
                                            {period.status}
                                        </Badge>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex gap-1">
                                            {period.status === 'active' && (
                                                <Button variant="ghost" size="icon" className="size-7" onClick={() => handleClose(period.id)} title="Close period">
                                                    <Lock className="size-3.5" />
                                                </Button>
                                            )}
                                            <Button variant="ghost" size="icon" className="size-7 text-red-500" onClick={() => handleDelete(period.id)} title="Delete">
                                                <Trash className="size-3.5" />
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
