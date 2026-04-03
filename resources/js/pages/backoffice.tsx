import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowUpRight,
    BadgeDollarSign,
    BarChart3,
    CalendarClock,
    Check,
    CircleDollarSign,
    Clock,
    Eye,
    FileText,
    Flame,
    Inbox,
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
    Zap,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CurrencyInput } from '@/components/currency-input';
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
import { show as showInvoice } from '@/routes/backoffice/invoice';
import { show as showLead } from '@/routes/backoffice/lead';
import { show as showProposal } from '@/routes/backoffice/proposal';
import { formatCurrency } from '@/types/lead';
import type { FollowUpType, LeadFollowUp } from '@/types/lead';

// ─── Types ──────────────────────────────────────────────────────

type ActionItem = {
    type: 'unresponded_inquiry' | 'hot_proposal' | 'overdue_follow_up' | 'today_follow_up' | 'expiring_proposal' | 'overdue_invoice';
    priority: number;
    id: number;
    label: string;
    sub: string;
    value: number | null;
    currency: string;
    route_type: 'lead' | 'proposal' | 'invoice';
    route_id: number;
};

type WeightedStage = {
    status: string;
    label: string;
    probability: number;
    raw_value: number;
    weighted_value: number;
    count: number;
};

type ProposalPipelineItem = {
    id: number;
    title: string;
    client_name: string;
    total: number;
    currency: string;
    days_waiting?: number;
    viewed_at?: string;
};

type CollectionBucket = { count: number; total: number };

type DueInvoice = {
    id: number;
    code: string;
    title: string;
    client_name: string;
    total: number;
    due_date: string;
};

type StageHealth = {
    status: string;
    label: string;
    count: number;
    avg_days: number;
    threshold: number;
    bottlenecked: number;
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
    action_queue: ActionItem[];
    weighted_pipeline: {
        stages: WeightedStage[];
        total_weighted: number;
    };
    activity_scorecard: {
        this_week: Record<string, number>;
        total_this_week: number;
        avg_per_day: number;
        last_week_total: number;
        avg_response_hours: number | null;
    };
    proposal_pipeline: {
        drafts_count: number;
        drafts_value: number;
        sent: ProposalPipelineItem[];
        viewed: ProposalPipelineItem[];
        acceptance_rate: number | null;
        avg_days_to_accept: number | null;
    };
    collection: {
        current: CollectionBucket;
        overdue_1_30: CollectionBucket;
        overdue_31_60: CollectionBucket;
        overdue_60_plus: CollectionBucket;
        total_outstanding: number;
        due_this_week: DueInvoice[];
        on_time_rate: number | null;
    };
    pipeline_health: StageHealth[];
};

// ─── Shared Components ──────────────────────────────────────────

const followUpIcons: Record<string, typeof Phone> = {
    call: Phone,
    email: Mail,
    meeting: Users,
    send_proposal: Send,
    other: CalendarClock,
};

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
    return <div className={`rounded-xl border bg-card p-4 shadow-sm ${className}`}>{children}</div>;
}

function StatCard({ label, value, sub, color, icon: Icon }: { label: string; value: string; sub?: string; color?: string; icon?: typeof TrendingUp }) {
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

function SectionHeader({ icon: Icon, title, badge }: { icon: typeof Zap; title: string; badge?: React.ReactNode }) {
    return (
        <div className="flex items-center gap-2">
            <Icon className="size-4" />
            <h2 className="text-sm font-semibold">{title}</h2>
            {badge}
        </div>
    );
}

function FollowUpItem({ item, onToggle }: {
    item: LeadFollowUp & { lead?: { id: number; company_name: string; status: string } };
    onToggle: (leadId: number, id: number) => void;
}) {
    const Icon = followUpIcons[item.type] ?? CalendarClock;
    const overdue = !item.completed_at && new Date(item.due_date) < new Date(new Date().toDateString());

    return (
        <div className={`flex items-center gap-2 rounded-md border px-3 py-1.5 ${overdue ? 'border-red-200 bg-red-50/50 dark:border-red-900/30 dark:bg-red-950/20' : 'bg-card'}`}>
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

// ─── Action Queue Helpers ───────────────────────────────────────

const actionConfig: Record<ActionItem['type'], { icon: typeof Zap; color: string; bg: string }> = {
    unresponded_inquiry: { icon: Inbox, color: 'text-red-600', bg: 'bg-red-100 dark:bg-red-950/40' },
    hot_proposal: { icon: Flame, color: 'text-orange-600', bg: 'bg-orange-100 dark:bg-orange-950/40' },
    overdue_follow_up: { icon: Clock, color: 'text-red-600', bg: 'bg-red-100 dark:bg-red-950/40' },
    today_follow_up: { icon: CalendarClock, color: 'text-amber-600', bg: 'bg-amber-100 dark:bg-amber-950/40' },
    expiring_proposal: { icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-100 dark:bg-amber-950/40' },
    overdue_invoice: { icon: BadgeDollarSign, color: 'text-red-600', bg: 'bg-red-100 dark:bg-red-950/40' },
};

const actionLabels: Record<ActionItem['type'], string> = {
    unresponded_inquiry: 'Respond',
    hot_proposal: 'Hot',
    overdue_follow_up: 'Overdue',
    today_follow_up: 'Today',
    expiring_proposal: 'Expiring',
    overdue_invoice: 'Collect',
};

function navigateAction(item: ActionItem) {
    switch (item.route_type) {
        case 'lead':
            router.visit(showLead(item.route_id).url);
            break;
        case 'proposal':
            router.visit(showProposal(item.route_id).url);
            break;
        case 'invoice':
            router.visit(showInvoice(item.route_id).url);
            break;
    }
}

// ─── Main Page ──────────────────────────────────────────────────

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
    const actionCount = data.action_queue.length;

    return (
        <div className="flex flex-col gap-5">
            {/* ── Header ── */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold">Sales Command Center</h1>
                    <p className="text-sm text-muted-foreground">
                        {actionCount > 0
                            ? `${actionCount} action${actionCount > 1 ? 's' : ''} need attention`
                            : 'All caught up'
                        }
                    </p>
                </div>
            </div>

            {/* ── 1. Priority Action Queue ── */}
            {actionCount > 0 && (
                <Card>
                    <SectionHeader
                        icon={Zap}
                        title="Priority Actions"
                        badge={
                            <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-medium text-red-700 dark:bg-red-950/40 dark:text-red-400">
                                {actionCount}
                            </span>
                        }
                    />
                    <p className="mb-3 mt-1 text-xs text-muted-foreground">Work top-to-bottom. Highest urgency first.</p>
                    <div className="space-y-1.5">
                        {data.action_queue.map((item) => {
                            const cfg = actionConfig[item.type];
                            const Icon = cfg.icon;
                            return (
                                <button
                                    key={`${item.type}-${item.id}`}
                                    type="button"
                                    className="flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors hover:bg-muted/50"
                                    onClick={() => navigateAction(item)}
                                >
                                    <div className={`flex size-7 shrink-0 items-center justify-center rounded-md ${cfg.bg}`}>
                                        <Icon className={`size-3.5 ${cfg.color}`} />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium">{item.label}</p>
                                        <p className="truncate text-xs text-muted-foreground">{item.sub}</p>
                                    </div>
                                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${cfg.bg} ${cfg.color}`}>
                                        {actionLabels[item.type]}
                                    </span>
                                    {item.value != null && item.value > 0 && (
                                        <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                                            {formatCurrency(item.value, item.currency)}
                                        </span>
                                    )}
                                    <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" />
                                </button>
                            );
                        })}
                    </div>
                </Card>
            )}

            {/* ── 2. Revenue Cockpit ── */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatCard
                    label="Pipeline Value"
                    value={formatCurrency(data.pipeline.total_value, goalCurrency)}
                    sub={`${data.pipeline.total_leads} active leads`}
                    icon={TrendingUp}
                />
                <StatCard
                    label="Weighted Forecast"
                    value={formatCurrency(data.weighted_pipeline.total_weighted, goalCurrency)}
                    sub="Probability-adjusted"
                    icon={Target}
                    color="text-blue-600"
                />
                <StatCard
                    label="Won This Month"
                    value={formatCurrency(data.revenue.current_month_won, goalCurrency)}
                    sub={monthlyGoal > 0 ? `${monthProgress.toFixed(0)}% of goal` : 'No goal set'}
                    color="text-green-600"
                    icon={Trophy}
                />
                <StatCard
                    label="Outstanding AR"
                    value={formatCurrency(data.collection.total_outstanding, goalCurrency)}
                    sub={data.collection.overdue_1_30.count + data.collection.overdue_31_60.count + data.collection.overdue_60_plus.count > 0
                        ? `${data.collection.overdue_1_30.count + data.collection.overdue_31_60.count + data.collection.overdue_60_plus.count} overdue`
                        : 'All current'
                    }
                    color={data.collection.overdue_60_plus.count > 0 ? 'text-red-600' : undefined}
                    icon={CircleDollarSign}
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
                                <div className="h-2.5 rounded-full bg-muted">
                                    <div
                                        className={`h-2.5 rounded-full transition-all ${monthProgress >= 100 ? 'bg-green-500' : monthProgress >= 70 ? 'bg-blue-500' : monthProgress >= 40 ? 'bg-orange-500' : 'bg-red-500'}`}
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
                                <div className="h-2.5 rounded-full bg-muted">
                                    <div
                                        className={`h-2.5 rounded-full transition-all ${quarterProgress >= 100 ? 'bg-green-500' : quarterProgress >= 70 ? 'bg-blue-500' : quarterProgress >= 40 ? 'bg-orange-500' : 'bg-red-500'}`}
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
                            <CurrencyInput className="h-8 text-xs" value={goalForm.monthly} onValueChange={(v) => setGoalForm({ ...goalForm, monthly: String(v) })} />
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label className="text-xs">Quarterly Target</Label>
                            <CurrencyInput className="h-8 text-xs" value={goalForm.quarterly} onValueChange={(v) => setGoalForm({ ...goalForm, quarterly: String(v) })} />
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

            {/* ── 3. Two-Column Grid: Activity + Proposals ── */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Activity Scorecard */}
                <Card>
                    <SectionHeader icon={BarChart3} title="Activity This Week" />
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {(['call', 'email', 'meeting', 'note'] as const).map((type) => {
                            const icons: Record<string, typeof Phone> = { call: Phone, email: Mail, meeting: Users, note: FileText };
                            const Icon = icons[type];
                            const count = data.activity_scorecard.this_week[type] ?? 0;
                            return (
                                <div key={type} className="flex items-center gap-2 rounded-lg border px-3 py-2">
                                    <Icon className="size-3.5 text-muted-foreground" />
                                    <div>
                                        <p className="text-lg font-semibold tabular-nums">{count}</p>
                                        <p className="text-[10px] capitalize text-muted-foreground">{type}s</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
                        <span>Total: <strong className="text-foreground">{data.activity_scorecard.total_this_week}</strong></span>
                        <span>Avg/day: <strong className="text-foreground">{data.activity_scorecard.avg_per_day}</strong></span>
                        <span>
                            vs last week:{' '}
                            <strong className={
                                data.activity_scorecard.total_this_week > data.activity_scorecard.last_week_total
                                    ? 'text-green-600'
                                    : data.activity_scorecard.total_this_week < data.activity_scorecard.last_week_total
                                      ? 'text-red-600'
                                      : 'text-foreground'
                            }>
                                {data.activity_scorecard.last_week_total}
                            </strong>
                        </span>
                        {data.activity_scorecard.avg_response_hours != null && (
                            <span>
                                Avg response: <strong className={data.activity_scorecard.avg_response_hours <= 24 ? 'text-green-600' : 'text-orange-600'}>
                                    {data.activity_scorecard.avg_response_hours}h
                                </strong>
                            </span>
                        )}
                    </div>
                </Card>

                {/* Proposal Pipeline */}
                <Card>
                    <SectionHeader icon={FileText} title="Proposal Pipeline" />
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-lg border px-3 py-2">
                            <p className="text-lg font-semibold tabular-nums">{data.proposal_pipeline.drafts_count}</p>
                            <p className="text-[10px] text-muted-foreground">Drafts</p>
                        </div>
                        <div className="rounded-lg border px-3 py-2">
                            <p className="text-lg font-semibold tabular-nums">{data.proposal_pipeline.sent.length}</p>
                            <p className="text-[10px] text-muted-foreground">Awaiting</p>
                        </div>
                        <div className="rounded-lg border border-orange-200 bg-orange-50/50 px-3 py-2 dark:border-orange-900/30 dark:bg-orange-950/20">
                            <p className="text-lg font-semibold tabular-nums text-orange-600">{data.proposal_pipeline.viewed.length}</p>
                            <p className="text-[10px] text-orange-600">Hot (Viewed)</p>
                        </div>
                        <div className="rounded-lg border px-3 py-2">
                            <p className="text-lg font-semibold tabular-nums">{data.proposal_pipeline.acceptance_rate != null ? `${data.proposal_pipeline.acceptance_rate}%` : '—'}</p>
                            <p className="text-[10px] text-muted-foreground">Win Rate (90d)</p>
                        </div>
                    </div>
                    {data.proposal_pipeline.avg_days_to_accept != null && (
                        <p className="mt-2 text-xs text-muted-foreground">
                            Avg time to accept: <strong className="text-foreground">{data.proposal_pipeline.avg_days_to_accept}d</strong>
                        </p>
                    )}
                    {data.proposal_pipeline.viewed.length > 0 && (
                        <div className="mt-3">
                            <p className="mb-1.5 flex items-center gap-1 text-xs font-medium text-orange-600">
                                <Flame className="size-3" /> Hot — Client Viewed
                            </p>
                            <div className="space-y-1">
                                {data.proposal_pipeline.viewed.map((p) => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        className="flex w-full items-center gap-2 rounded-md border border-orange-200 bg-orange-50/50 px-3 py-1.5 text-left transition-colors hover:bg-orange-50 dark:border-orange-900/30 dark:bg-orange-950/20 dark:hover:bg-orange-950/30"
                                        onClick={() => router.visit(showProposal(p.id).url)}
                                    >
                                        <Eye className="size-3 text-orange-500" />
                                        <span className="flex-1 truncate text-sm font-medium">{p.title}</span>
                                        <span className="text-xs text-muted-foreground">{p.client_name}</span>
                                        <span className="text-xs font-medium tabular-nums">{formatCurrency(p.total, p.currency)}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                    {data.proposal_pipeline.sent.length > 0 && (
                        <div className="mt-3">
                            <p className="mb-1.5 text-xs font-medium text-muted-foreground">Sent — Waiting for Response</p>
                            <div className="space-y-1">
                                {data.proposal_pipeline.sent.map((p) => (
                                    <button
                                        key={p.id}
                                        type="button"
                                        className="flex w-full items-center gap-2 rounded-md border px-3 py-1.5 text-left transition-colors hover:bg-muted/50"
                                        onClick={() => router.visit(showProposal(p.id).url)}
                                    >
                                        <Send className="size-3 text-muted-foreground" />
                                        <span className="flex-1 truncate text-sm font-medium">{p.title}</span>
                                        <span className="text-xs text-muted-foreground">{p.client_name}</span>
                                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium tabular-nums ${(p.days_waiting ?? 0) > 7 ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400' : 'bg-muted text-muted-foreground'}`}>
                                            {p.days_waiting}d
                                        </span>
                                        <span className="text-xs font-medium tabular-nums">{formatCurrency(p.total, p.currency)}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </Card>
            </div>

            {/* ── 4. Two-Column Grid: Collection + Pipeline Health ── */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Collection Tracker */}
                <Card>
                    <SectionHeader icon={CircleDollarSign} title="Collection Tracker" />
                    <div className="mt-3">
                        {/* Aging bar */}
                        <div className="mb-3 flex h-6 overflow-hidden rounded-lg">
                            {[
                                { bucket: data.collection.current, color: 'bg-green-500', label: 'Current' },
                                { bucket: data.collection.overdue_1_30, color: 'bg-amber-500', label: '1-30d' },
                                { bucket: data.collection.overdue_31_60, color: 'bg-orange-500', label: '31-60d' },
                                { bucket: data.collection.overdue_60_plus, color: 'bg-red-500', label: '60+d' },
                            ].map(({ bucket, color, label }) => {
                                const pct = data.collection.total_outstanding > 0
                                    ? (bucket.total / data.collection.total_outstanding) * 100
                                    : 0;
                                if (pct === 0) return null;
                                return (
                                    <div
                                        key={label}
                                        className={`${color} flex items-center justify-center text-[10px] font-medium text-white`}
                                        style={{ width: `${Math.max(pct, 5)}%` }}
                                        title={`${label}: ${formatCurrency(bucket.total, goalCurrency)}`}
                                    >
                                        {pct > 10 && label}
                                    </div>
                                );
                            })}
                            {data.collection.total_outstanding === 0 && (
                                <div className="flex flex-1 items-center justify-center bg-muted text-[10px] text-muted-foreground">No outstanding</div>
                            )}
                        </div>
                        <div className="grid grid-cols-4 gap-2 text-center">
                            {[
                                { label: 'Current', bucket: data.collection.current, color: 'text-green-600' },
                                { label: '1-30d', bucket: data.collection.overdue_1_30, color: 'text-amber-600' },
                                { label: '31-60d', bucket: data.collection.overdue_31_60, color: 'text-orange-600' },
                                { label: '60+d', bucket: data.collection.overdue_60_plus, color: 'text-red-600' },
                            ].map(({ label, bucket, color }) => (
                                <div key={label}>
                                    <p className={`text-sm font-semibold tabular-nums ${bucket.count > 0 ? color : ''}`}>{bucket.count}</p>
                                    <p className="text-[10px] text-muted-foreground">{label}</p>
                                    {bucket.total > 0 && (
                                        <p className="text-[10px] tabular-nums text-muted-foreground">{formatCurrency(bucket.total, goalCurrency)}</p>
                                    )}
                                </div>
                            ))}
                        </div>
                        {data.collection.on_time_rate != null && (
                            <p className="mt-2 text-xs text-muted-foreground">
                                On-time payment rate: <strong className={data.collection.on_time_rate >= 80 ? 'text-green-600' : 'text-orange-600'}>{data.collection.on_time_rate}%</strong>
                            </p>
                        )}
                    </div>
                    {data.collection.due_this_week.length > 0 && (
                        <div className="mt-3">
                            <p className="mb-1.5 text-xs font-medium text-muted-foreground">Due This Week</p>
                            <div className="space-y-1">
                                {data.collection.due_this_week.map((inv) => (
                                    <button
                                        key={inv.id}
                                        type="button"
                                        className="flex w-full items-center gap-2 rounded-md border px-3 py-1.5 text-left transition-colors hover:bg-muted/50"
                                        onClick={() => router.visit(showInvoice(inv.id).url)}
                                    >
                                        <span className="flex-1 truncate text-sm font-medium">{inv.title ?? inv.code}</span>
                                        <span className="text-xs text-muted-foreground">{inv.client_name}</span>
                                        <span className="text-xs text-muted-foreground">{inv.due_date}</span>
                                        <span className="text-xs font-medium tabular-nums">{formatCurrency(inv.total, goalCurrency)}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </Card>

                {/* Pipeline Health */}
                <Card>
                    <SectionHeader icon={BarChart3} title="Pipeline Health" />
                    <div className="mt-3 space-y-2.5">
                        {data.pipeline_health.map((stage) => {
                            const ratio = stage.threshold > 0 ? stage.avg_days / stage.threshold : 0;
                            const barColor = ratio >= 1 ? 'bg-red-500' : ratio >= 0.7 ? 'bg-amber-500' : 'bg-green-500';
                            const barWidth = Math.min(100, ratio * 100);

                            return (
                                <div key={stage.status}>
                                    <div className="mb-1 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-medium">{stage.label}</span>
                                            <span className="text-[10px] text-muted-foreground">{stage.count} leads</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {stage.bottlenecked > 0 && (
                                                <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-700 dark:bg-red-950/40 dark:text-red-400">
                                                    {stage.bottlenecked} stuck
                                                </span>
                                            )}
                                            <span className="text-xs tabular-nums text-muted-foreground">
                                                {stage.avg_days}d / {stage.threshold}d
                                            </span>
                                        </div>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-muted">
                                        <div
                                            className={`h-1.5 rounded-full transition-all ${barColor}`}
                                            style={{ width: `${barWidth}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Weighted Pipeline Breakdown */}
                    <div className="mt-4 border-t pt-3">
                        <p className="mb-2 text-xs font-medium text-muted-foreground">Weighted Pipeline</p>
                        <div className="space-y-1.5">
                            {data.weighted_pipeline.stages.map((stage) => (
                                <div key={stage.status} className="flex items-center justify-between text-xs">
                                    <span className="text-muted-foreground">
                                        {stage.label} <span className="text-[10px]">({stage.probability}%)</span>
                                    </span>
                                    <span className="tabular-nums">
                                        <span className="text-muted-foreground">{formatCurrency(stage.raw_value, goalCurrency)}</span>
                                        <span className="mx-1 text-muted-foreground/50">&rarr;</span>
                                        <span className="font-medium">{formatCurrency(stage.weighted_value, goalCurrency)}</span>
                                    </span>
                                </div>
                            ))}
                            <div className="flex items-center justify-between border-t pt-1.5 text-xs font-medium">
                                <span>Expected Revenue</span>
                                <span className="tabular-nums text-blue-600">{formatCurrency(data.weighted_pipeline.total_weighted, goalCurrency)}</span>
                            </div>
                        </div>
                    </div>
                </Card>
            </div>

            {/* ── 5. Bottom Grid: Follow-ups + Wins/Losses + Re-engagement + Stale ── */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Follow-ups Detail */}
                <Card className="lg:row-span-2">
                    <SectionHeader
                        icon={CalendarClock}
                        title="Upcoming Follow-ups"
                        badge={
                            data.follow_ups.overdue.length > 0
                                ? <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-medium text-red-700 dark:bg-red-950/40 dark:text-red-400">{data.follow_ups.overdue.length} overdue</span>
                                : undefined
                        }
                    />

                    <div className="mt-3">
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
                    </div>
                </Card>

                {/* Pipeline Summary */}
                <Card>
                    <SectionHeader icon={BarChart3} title="Pipeline" />
                    <div className="mt-3 space-y-2">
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
                        <SectionHeader
                            icon={AlertTriangle}
                            title={`Stale Leads (${data.stale_leads.length})`}
                        />
                        <div className="mt-3 space-y-1">
                            {data.stale_leads.slice(0, 5).map((lead) => (
                                <button
                                    key={lead.id}
                                    type="button"
                                    className="flex w-full items-center gap-2 rounded-md border border-red-200 bg-red-50/50 px-3 py-1.5 text-left hover:bg-red-50 dark:border-red-900/30 dark:bg-red-950/20 dark:hover:bg-red-950/30"
                                    onClick={() => router.visit(showLead(lead.id).url)}
                                >
                                    <span className="flex-1 text-sm font-medium">{lead.company_name}</span>
                                    <span className="text-xs capitalize text-muted-foreground">{lead.status.replace('_', ' ')}</span>
                                    <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-medium text-red-700 dark:bg-red-950/40 dark:text-red-400">{lead.stale_days}d</span>
                                </button>
                            ))}
                        </div>
                    </Card>
                )}
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {/* Recent Wins & Losses */}
                <Card>
                    <SectionHeader icon={Trophy} title="Recent Wins & Losses" />
                    <div className="mt-3">
                        {data.recent_activity.length > 0 ? (
                            <div className="space-y-1.5">
                                {data.recent_activity.map((a) => (
                                    <div key={a.id} className="flex items-center gap-2 rounded-md border px-3 py-1.5">
                                        <div className={`flex size-5 items-center justify-center rounded-full ${a.outcome === 'won' ? 'bg-green-100 dark:bg-green-950/40' : 'bg-red-100 dark:bg-red-950/40'}`}>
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
                    </div>
                </Card>

                {/* Re-engagement */}
                {data.re_engagement.length > 0 && (
                    <Card>
                        <SectionHeader icon={RefreshCcw} title="Re-engagement Candidates" />
                        <p className="mt-1 mb-3 text-xs text-muted-foreground">Lost 90+ days ago — consider re-approaching</p>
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

                {/* Win Rate Card */}
                <Card>
                    <SectionHeader icon={Target} title="Win Rate Trend" />
                    <div className="mt-3 flex items-end gap-6">
                        <div>
                            <p className="text-3xl font-bold tabular-nums">{data.win_rate.recent}%</p>
                            <p className="text-xs text-muted-foreground">Last 90 days</p>
                        </div>
                        <div className="flex items-center gap-1 pb-1">
                            {data.win_rate.trend > 0 ? (
                                <span className="text-sm font-medium text-green-600">+{data.win_rate.trend}pp</span>
                            ) : data.win_rate.trend < 0 ? (
                                <span className="text-sm font-medium text-red-600">{data.win_rate.trend}pp</span>
                            ) : (
                                <span className="text-sm font-medium text-muted-foreground">0pp</span>
                            )}
                            <span className="text-xs text-muted-foreground">vs prior 90d</span>
                        </div>
                    </div>
                </Card>
            </div>
        </div>
    );
}

Backoffice.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
