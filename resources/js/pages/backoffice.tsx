import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowDown,
    ArrowUp,
    CalendarClock,
    Check,
    Clock,
    Loader2,
    Mail,
    Minus,
    Phone,
    RefreshCcw,
    Send,
    Settings2,
    Target,
    TrendingUp,
    Trophy,
    Users,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { jsonHeaders } from '@/lib/csrf';
import { show as showLead } from '@/routes/backoffice/lead';
import { formatCurrency } from '@/types/lead';
import type { FollowUpType, LeadFollowUp } from '@/types/lead';

const followUpIcons: Record<string, typeof Phone> = {
    call: Phone,
    email: Mail,
    meeting: Users,
    send_proposal: Send,
    other: CalendarClock,
};

type DashboardData = {
    follow_ups: {
        today: (LeadFollowUp & { lead?: { id: number; company_name: string; status: string } })[];
        overdue: (LeadFollowUp & { lead?: { id: number; company_name: string; status: string } })[];
        upcoming: (LeadFollowUp & { lead?: { id: number; company_name: string; status: string } })[];
    };
    stale_leads: {
        id: number;
        company_name: string;
        status: string;
        stale_days: number;
        assignee: { id: number; name: string } | null;
        estimated_value: number | null;
        currency: string;
    }[];
    pipeline: {
        stages: { status: string; label: string; count: number; total_value: number }[];
        total_value: number;
        total_leads: number;
    };
    revenue: {
        goal: { monthly: number; quarterly: number; currency: string } | null;
        current_month_won: number;
        current_quarter_won: number;
    };
    recent_activity: {
        id: number;
        lead: { id: number; company_name: string; estimated_value: number | null; currency: string; won_reason: string | null; lost_reason: string | null } | null;
        user: { id: number; name: string } | null;
        outcome: string | null;
        created_at: string;
    }[];
    pending_proposals: {
        id: number;
        title: string;
        status: string;
        total: number;
        currency: string;
        sent_at: string | null;
        viewed_at: string | null;
        client: { id: number; name: string } | null;
        lead: { id: number; company_name: string } | null;
    }[];
    re_engagement: {
        id: number;
        company_name: string;
        estimated_value: number | null;
        currency: string;
        lost_reason: string | null;
        days_since_lost: number;
    }[];
    win_rate: {
        recent: number;
        prior: number;
        trend: number;
    };
};

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
    return <div className={`rounded-xl border bg-card p-4 shadow-sm ${className}`}>{children}</div>;
}

function StatCard({ label, value, sub, color, icon: Icon }: { label: string; value: string; sub?: string; color?: string; icon?: typeof TrendingUp }) {
    return (
        <Card>
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm text-muted-foreground">{label}</p>
                    <p className={`mt-1 text-2xl font-semibold tabular-nums ${color ?? ''}`}>{value}</p>
                    {sub && <p className="mt-0.5 text-xs text-muted-foreground">{sub}</p>}
                </div>
                {Icon && <Icon className="size-5 text-muted-foreground" />}
            </div>
        </Card>
    );
}

function FollowUpItem({ item, onToggle }: {
    item: LeadFollowUp & { lead?: { id: number; company_name: string; status: string } };
    onToggle: (leadId: number, id: number) => void;
}) {
    const Icon = followUpIcons[item.type] ?? CalendarClock;
    const overdue = !item.completed_at && new Date(item.due_date) < new Date(new Date().toDateString());

    return (
        <div className={`flex items-center gap-2 rounded-md border px-3 py-1.5 ${overdue ? 'border-red-200 bg-red-50/50' : 'bg-card'}`}>
            <button
                type="button"
                onClick={() => item.lead && onToggle(item.lead.id, item.id)}
                className="flex size-5 shrink-0 items-center justify-center rounded border border-border transition-colors hover:border-green-500"
            >
                {item.completed_at && <Check className="size-3 text-green-500" />}
            </button>
            <Icon className="size-3.5 shrink-0 text-muted-foreground" />
            <button
                type="button"
                className="min-w-0 flex-1 text-left text-sm hover:underline"
                onClick={() => item.lead && router.visit(showLead(item.lead.id).url)}
            >
                <span className="font-medium">{item.lead?.company_name}</span>
                {item.note && <span className="text-muted-foreground"> — {item.note}</span>}
            </button>
            {item.assignee && (
                <span className="shrink-0 text-xs text-muted-foreground">{item.assignee.name}</span>
            )}
            <span className={`shrink-0 text-xs ${overdue ? 'font-medium text-red-600' : 'text-muted-foreground'}`}>
                {item.due_date.slice(0, 10)}
            </span>
        </div>
    );
}

export default function Backoffice() {
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [showGoalForm, setShowGoalForm] = useState(false);
    const [goalForm, setGoalForm] = useState({ monthly: '', quarterly: '', currency: 'IDR' });
    const [savingGoal, setSavingGoal] = useState(false);

    const fetchData = useCallback(async () => {
        try {
            const res = await fetch('/backoffice/dashboard/data', { headers: { Accept: 'application/json' } });
            if (res.ok) {
                const json = await res.json();
                setData(json);
                if (json.revenue.goal) {
                    setGoalForm({
                        monthly: String(json.revenue.goal.monthly),
                        quarterly: String(json.revenue.goal.quarterly),
                        currency: json.revenue.goal.currency,
                    });
                }
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    const toggleFollowUp = async (leadId: number, id: number) => {
        await fetch(`/backoffice/lead/${leadId}/follow-up/${id}/toggle`, {
            method: 'PATCH',
            headers: jsonHeaders(),
        });
        fetchData();
    };

    const saveGoal = async () => {
        setSavingGoal(true);
        try {
            const res = await fetch('/backoffice/dashboard/set-goal', {
                method: 'POST',
                headers: jsonHeaders(),
                body: JSON.stringify({
                    monthly: Number(goalForm.monthly),
                    quarterly: Number(goalForm.quarterly),
                    currency: goalForm.currency,
                }),
            });
            if (res.ok) {
                toast.success('Revenue goal saved.');
                setShowGoalForm(false);
                fetchData();
            }
        } finally {
            setSavingGoal(false);
        }
    };

    if (loading || !data) {
        return (
            <div className="flex items-center justify-center py-24">
                <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
        );
    }

    const goalCurrency = data.revenue.goal?.currency ?? 'IDR';
    const monthlyGoal = data.revenue.goal?.monthly ?? 0;
    const quarterlyGoal = data.revenue.goal?.quarterly ?? 0;
    const monthProgress = monthlyGoal > 0 ? Math.min(100, (data.revenue.current_month_won / monthlyGoal) * 100) : 0;
    const quarterProgress = quarterlyGoal > 0 ? Math.min(100, (data.revenue.current_quarter_won / quarterlyGoal) * 100) : 0;
    const overdueCount = data.follow_ups.overdue.length;
    const todayCount = data.follow_ups.today.length;

    return (
        <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Dashboard</h1>
                    <p className="text-sm text-muted-foreground">
                        {overdueCount > 0
                            ? `${overdueCount} overdue follow-up${overdueCount > 1 ? 's' : ''} need attention`
                            : todayCount > 0
                              ? `${todayCount} follow-up${todayCount > 1 ? 's' : ''} due today`
                              : 'All caught up'
                        }
                    </p>
                </div>
            </div>

            {/* Top Stats */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <StatCard
                    label="Pipeline Value"
                    value={formatCurrency(data.pipeline.total_value, goalCurrency)}
                    sub={`${data.pipeline.total_leads} active leads`}
                    icon={TrendingUp}
                />
                <StatCard
                    label="Win Rate (90d)"
                    value={`${data.win_rate.recent}%`}
                    sub={data.win_rate.trend > 0 ? `+${data.win_rate.trend}pp vs prior` : data.win_rate.trend < 0 ? `${data.win_rate.trend}pp vs prior` : 'Same as prior'}
                    color={data.win_rate.recent >= 30 ? 'text-green-600' : data.win_rate.recent >= 15 ? 'text-orange-600' : 'text-red-600'}
                    icon={Trophy}
                />
                <StatCard
                    label="Won This Month"
                    value={formatCurrency(data.revenue.current_month_won, goalCurrency)}
                    sub={monthlyGoal > 0 ? `${monthProgress.toFixed(0)}% of goal` : 'No goal set'}
                    color="text-green-600"
                    icon={Target}
                />
                <StatCard
                    label="Won This Quarter"
                    value={formatCurrency(data.revenue.current_quarter_won, goalCurrency)}
                    sub={quarterlyGoal > 0 ? `${quarterProgress.toFixed(0)}% of goal` : 'No goal set'}
                    icon={Target}
                />
            </div>

            {/* Revenue Goal Progress */}
            {(monthlyGoal > 0 || quarterlyGoal > 0) && (
                <Card>
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-sm font-semibold">Revenue Goal Progress</h2>
                        <Button variant="ghost" size="sm" onClick={() => setShowGoalForm(!showGoalForm)}>
                            <Settings2 className="size-3.5" />
                        </Button>
                    </div>
                    <div className="space-y-3">
                        {monthlyGoal > 0 && (
                            <div>
                                <div className="mb-1 flex items-center justify-between text-xs">
                                    <span className="text-muted-foreground">Monthly</span>
                                    <span className="tabular-nums">{formatCurrency(data.revenue.current_month_won, goalCurrency)} / {formatCurrency(monthlyGoal, goalCurrency)}</span>
                                </div>
                                <div className="h-3 rounded-full bg-muted">
                                    <div
                                        className={`h-3 rounded-full transition-all ${monthProgress >= 100 ? 'bg-green-500' : monthProgress >= 70 ? 'bg-blue-500' : monthProgress >= 40 ? 'bg-orange-500' : 'bg-red-500'}`}
                                        style={{ width: `${monthProgress}%` }}
                                    />
                                </div>
                            </div>
                        )}
                        {quarterlyGoal > 0 && (
                            <div>
                                <div className="mb-1 flex items-center justify-between text-xs">
                                    <span className="text-muted-foreground">Quarterly</span>
                                    <span className="tabular-nums">{formatCurrency(data.revenue.current_quarter_won, goalCurrency)} / {formatCurrency(quarterlyGoal, goalCurrency)}</span>
                                </div>
                                <div className="h-3 rounded-full bg-muted">
                                    <div
                                        className={`h-3 rounded-full transition-all ${quarterProgress >= 100 ? 'bg-green-500' : quarterProgress >= 70 ? 'bg-blue-500' : quarterProgress >= 40 ? 'bg-orange-500' : 'bg-red-500'}`}
                                        style={{ width: `${quarterProgress}%` }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </Card>
            )}

            {/* Goal Form */}
            {(showGoalForm || (!monthlyGoal && !quarterlyGoal)) && (
                <Card>
                    <h2 className="mb-3 text-sm font-semibold">Set Revenue Goal</h2>
                    <div className="grid grid-cols-3 gap-3">
                        <div className="flex flex-col gap-1">
                            <Label className="text-xs">Monthly Target</Label>
                            <Input type="number" min="0" className="h-8 text-xs" value={goalForm.monthly} onChange={(e) => setGoalForm({ ...goalForm, monthly: e.target.value })} />
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label className="text-xs">Quarterly Target</Label>
                            <Input type="number" min="0" className="h-8 text-xs" value={goalForm.quarterly} onChange={(e) => setGoalForm({ ...goalForm, quarterly: e.target.value })} />
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label className="text-xs">Currency</Label>
                            <Select value={goalForm.currency} onValueChange={(v) => setGoalForm({ ...goalForm, currency: v })}>
                                <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="IDR">IDR</SelectItem>
                                    <SelectItem value="USD">USD</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                        <Button size="sm" onClick={saveGoal} disabled={savingGoal}>
                            {savingGoal && <Loader2 className="size-4 animate-spin" />}
                            Save Goal
                        </Button>
                        {monthlyGoal > 0 && (
                            <Button size="sm" variant="ghost" onClick={() => setShowGoalForm(false)}>Cancel</Button>
                        )}
                    </div>
                </Card>
            )}

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Follow-ups */}
                <Card className="lg:row-span-2">
                    <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                        <CalendarClock className="size-4" />
                        Follow-ups
                        {overdueCount > 0 && (
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-medium text-red-700">{overdueCount} overdue</span>
                        )}
                    </h2>

                    {data.follow_ups.overdue.length > 0 && (
                        <div className="mb-3">
                            <p className="mb-1.5 text-xs font-medium text-red-600">Overdue</p>
                            <div className="space-y-1">
                                {data.follow_ups.overdue.map((item) => (
                                    <FollowUpItem key={item.id} item={item} onToggle={toggleFollowUp} />
                                ))}
                            </div>
                        </div>
                    )}

                    {data.follow_ups.today.length > 0 && (
                        <div className="mb-3">
                            <p className="mb-1.5 text-xs font-medium text-orange-600">Today</p>
                            <div className="space-y-1">
                                {data.follow_ups.today.map((item) => (
                                    <FollowUpItem key={item.id} item={item} onToggle={toggleFollowUp} />
                                ))}
                            </div>
                        </div>
                    )}

                    {data.follow_ups.upcoming.length > 0 && (
                        <div>
                            <p className="mb-1.5 text-xs font-medium text-muted-foreground">Next 7 days</p>
                            <div className="space-y-1">
                                {data.follow_ups.upcoming.map((item) => (
                                    <FollowUpItem key={item.id} item={item} onToggle={toggleFollowUp} />
                                ))}
                            </div>
                        </div>
                    )}

                    {data.follow_ups.overdue.length === 0 && data.follow_ups.today.length === 0 && data.follow_ups.upcoming.length === 0 && (
                        <p className="py-4 text-center text-sm text-muted-foreground">No pending follow-ups.</p>
                    )}
                </Card>

                {/* Pipeline Summary */}
                <Card>
                    <h2 className="mb-3 text-sm font-semibold">Pipeline</h2>
                    <div className="space-y-2">
                        {data.pipeline.stages.map((stage) => {
                            const width = data.pipeline.total_leads > 0 ? (stage.count / data.pipeline.total_leads) * 100 : 0;
                            return (
                                <div key={stage.status} className="flex items-center gap-3">
                                    <span className="w-28 text-right text-xs text-muted-foreground">{stage.label}</span>
                                    <div className="flex-1">
                                        <div
                                            className="flex h-5 items-center rounded bg-primary/15 px-2 text-[10px] font-medium"
                                            style={{ width: `${Math.max(width, 8)}%` }}
                                        >
                                            {stage.count}
                                        </div>
                                    </div>
                                    <span className="w-24 text-right text-xs tabular-nums text-muted-foreground">
                                        {formatCurrency(stage.total_value, goalCurrency)}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </Card>

                {/* Stale Leads */}
                {data.stale_leads.length > 0 && (
                    <Card>
                        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                            <AlertTriangle className="size-4 text-red-500" />
                            Stale Leads ({data.stale_leads.length})
                        </h2>
                        <div className="space-y-1">
                            {data.stale_leads.slice(0, 5).map((lead) => (
                                <button
                                    key={lead.id}
                                    type="button"
                                    className="flex w-full items-center gap-2 rounded-md border border-red-200 bg-red-50/50 px-3 py-1.5 text-left hover:bg-red-50"
                                    onClick={() => router.visit(showLead(lead.id).url)}
                                >
                                    <span className="flex-1 text-sm font-medium">{lead.company_name}</span>
                                    <span className="text-xs capitalize text-muted-foreground">{lead.status.replace('_', ' ')}</span>
                                    <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-700">{lead.stale_days}d</span>
                                </button>
                            ))}
                        </div>
                    </Card>
                )}
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Pending Proposals */}
                {data.pending_proposals.length > 0 && (
                    <Card>
                        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                            <Send className="size-4" />
                            Proposals Awaiting Response
                        </h2>
                        <div className="space-y-1.5">
                            {data.pending_proposals.map((p) => (
                                <div key={p.id} className="flex items-center gap-2 rounded-md border px-3 py-1.5">
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium">{p.title}</p>
                                        <p className="text-xs text-muted-foreground">{p.client?.name}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {p.viewed_at && (
                                            <span className="rounded-full bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 ring-1 ring-inset ring-purple-700/10">
                                                Viewed
                                            </span>
                                        )}
                                        <span className="text-xs font-medium tabular-nums">{formatCurrency(p.total, p.currency)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </Card>
                )}

                {/* Recent Activity */}
                <Card>
                    <h2 className="mb-3 text-sm font-semibold">Recent Wins & Losses</h2>
                    {data.recent_activity.length > 0 ? (
                        <div className="space-y-1.5">
                            {data.recent_activity.map((a) => (
                                <div key={a.id} className="flex items-center gap-2 rounded-md border px-3 py-1.5">
                                    <div className={`flex size-5 items-center justify-center rounded-full ${a.outcome === 'won' ? 'bg-green-100' : 'bg-red-100'}`}>
                                        {a.outcome === 'won' ? <Trophy className="size-3 text-green-600" /> : <X className="size-3 text-red-600" />}
                                    </div>
                                    <span className="flex-1 text-sm font-medium">{a.lead?.company_name}</span>
                                    {a.lead?.estimated_value && (
                                        <span className={`text-xs font-medium tabular-nums ${a.outcome === 'won' ? 'text-green-600' : 'text-red-600'}`}>
                                            {formatCurrency(Number(a.lead.estimated_value), a.lead.currency)}
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="py-4 text-center text-sm text-muted-foreground">No recent activity.</p>
                    )}
                </Card>

                {/* Re-engagement */}
                {data.re_engagement.length > 0 && (
                    <Card>
                        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                            <RefreshCcw className="size-4" />
                            Re-engagement Candidates
                        </h2>
                        <p className="mb-2 text-xs text-muted-foreground">Lost 90+ days ago — consider re-approaching</p>
                        <div className="space-y-1.5">
                            {data.re_engagement.map((lead) => (
                                <button
                                    key={lead.id}
                                    type="button"
                                    className="flex w-full items-center gap-2 rounded-md border px-3 py-1.5 text-left transition-colors hover:bg-muted/50"
                                    onClick={() => router.visit(showLead(lead.id).url)}
                                >
                                    <span className="flex-1 text-sm font-medium">{lead.company_name}</span>
                                    {lead.lost_reason && (
                                        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] capitalize text-muted-foreground">
                                            {lead.lost_reason.replace(/_/g, ' ')}
                                        </span>
                                    )}
                                    <span className="text-xs text-muted-foreground">{lead.days_since_lost}d ago</span>
                                    {lead.estimated_value && (
                                        <span className="text-xs font-medium tabular-nums">{formatCurrency(Number(lead.estimated_value), lead.currency)}</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </Card>
                )}
            </div>
        </div>
    );
}

Backoffice.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
