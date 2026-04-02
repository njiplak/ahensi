import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    CalendarClock,
    Check,
    Clock,
    Eye,
    GripVertical,
    Loader2,
    Mail,
    MessageSquarePlus,
    Phone,
    Plus,
    Send,
    Users,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { jsonHeaders } from '@/lib/csrf';
import { show } from '@/routes/backoffice/lead';
import type { Lead, LeadStatus } from '@/types/lead';
import { formatCurrency } from '@/types/lead';
import WinLossDialog from './win-loss-dialog';

type EnrichedLead = Lead & {
    win_probability?: number;
    next_action?: { type: string; action: string; icon: string } | null;
    proposal_status?: string;
    proposal_viewed_at?: string | null;
};

const statusColumns: { key: LeadStatus; label: string; color: string }[] = [
    { key: 'inquiry', label: 'Inquiry', color: 'border-t-gray-400' },
    { key: 'qualified', label: 'Qualified', color: 'border-t-blue-500' },
    { key: 'proposal_sent', label: 'Proposal Sent', color: 'border-t-purple-500' },
    { key: 'negotiating', label: 'Negotiating', color: 'border-t-yellow-500' },
    { key: 'won', label: 'Won', color: 'border-t-green-500' },
    { key: 'lost', label: 'Lost', color: 'border-t-red-500' },
];

function scoreColor(score: number): string {
    if (score >= 70) return 'bg-green-500';
    if (score >= 40) return 'bg-orange-500';
    return 'bg-red-500';
}

function probColor(prob: number): string {
    if (prob >= 60) return 'text-green-600';
    if (prob >= 30) return 'text-orange-600';
    return 'text-red-600';
}

function staleBorderClass(level: string | null | undefined): string {
    if (level === 'stale') return 'ring-2 ring-red-400/60';
    if (level === 'warning') return 'ring-2 ring-orange-400/60';
    return '';
}

const activityTypes = [
    { value: 'note', label: 'Note', icon: MessageSquarePlus },
    { value: 'call', label: 'Call', icon: Phone },
    { value: 'email', label: 'Email', icon: Mail },
    { value: 'meeting', label: 'Meeting', icon: Users },
];

function QuickLogPopup({ leadId, onClose, onDone }: { leadId: number; onClose: () => void; onDone: () => void }) {
    const [type, setType] = useState('note');
    const [description, setDescription] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (!description.trim()) return;
        setSubmitting(true);
        try {
            const res = await fetch(`/backoffice/lead/${leadId}/activity`, {
                method: 'POST',
                headers: jsonHeaders(),
                body: JSON.stringify({ type, description }),
            });
            if (res.ok) {
                toast.success('Activity logged.');
                onDone();
            } else {
                toast.error('Failed to log activity.');
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className="absolute right-0 top-full z-20 mt-1 w-64 rounded-lg border bg-card p-3 shadow-xl"
            onClick={(e) => e.stopPropagation()}
        >
            <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium">Quick Log</span>
                <button type="button" onClick={onClose}><X className="size-3.5 text-muted-foreground" /></button>
            </div>
            <div className="mb-2 flex gap-1">
                {activityTypes.map((t) => {
                    const Icon = t.icon;
                    return (
                        <button
                            key={t.value}
                            type="button"
                            className={`flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium transition-colors ${type === t.value ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'}`}
                            onClick={() => setType(t.value)}
                        >
                            <Icon className="size-3" />
                            {t.label}
                        </button>
                    );
                })}
            </div>
            <Textarea
                rows={2}
                className="mb-2 text-xs"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What happened?"
                autoFocus
                onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        e.preventDefault();
                        handleSubmit();
                    }
                }}
            />
            <Button size="sm" className="w-full" onClick={handleSubmit} disabled={submitting || !description.trim()}>
                {submitting ? <Loader2 className="size-3 animate-spin" /> : <Check className="size-3" />}
                Log
            </Button>
        </div>
    );
}

export default function LeadPipeline() {
    const [leads, setLeads] = useState<EnrichedLead[]>([]);
    const [loading, setLoading] = useState(true);
    const [dragLead, setDragLead] = useState<EnrichedLead | null>(null);
    const [winLossLead, setWinLossLead] = useState<{ lead: EnrichedLead; status: 'won' | 'lost' } | null>(null);
    const [winLossSubmitting, setWinLossSubmitting] = useState(false);
    const [quickLogLeadId, setQuickLogLeadId] = useState<number | null>(null);

    const reload = useCallback(async () => {
        try {
            const res = await fetch('/backoffice/lead/enriched-pipeline');
            const json = await res.json();
            setLeads(json.items ?? []);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { reload(); }, [reload]);

    const updateStatus = async (leadId: number, payload: Record<string, unknown>) => {
        const res = await fetch(`/backoffice/lead/${leadId}/status`, {
            method: 'PATCH',
            headers: jsonHeaders(),
            body: JSON.stringify(payload),
        });
        if (res.ok) {
            reload();
        } else {
            const json = await res.json().catch(() => ({}));
            toast.error(json.message ?? 'Failed to update status.');
            reload();
        }
    };

    const handleDragStart = (lead: EnrichedLead) => setDragLead(lead);
    const handleDragOver = (e: React.DragEvent) => e.preventDefault();

    const handleDrop = (status: LeadStatus) => {
        if (!dragLead || dragLead.status === status) { setDragLead(null); return; }
        if (status === 'won' || status === 'lost') {
            setWinLossLead({ lead: dragLead, status });
            setDragLead(null);
            return;
        }
        setLeads((prev) => prev.map((l) => (l.id === dragLead.id ? { ...l, status } : l)));
        updateStatus(dragLead.id, { status });
        setDragLead(null);
    };

    const handleWinLossConfirm = async (data: Record<string, unknown>) => {
        if (!winLossLead) return;
        setWinLossSubmitting(true);
        try { await updateStatus(winLossLead.lead.id, data); } finally { setWinLossSubmitting(false); setWinLossLead(null); }
    };

    const leadsByStatus = (status: LeadStatus) => leads.filter((l) => l.status === status);
    const columnTotal = (status: LeadStatus) => leadsByStatus(status).reduce((sum, l) => sum + (Number(l.estimated_value) || 0), 0);

    if (loading) {
        return <div className="flex items-center justify-center py-12"><Loader2 className="size-6 animate-spin text-muted-foreground" /></div>;
    }

    if (leads.length === 0) {
        return <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center"><p className="text-sm text-muted-foreground">No leads yet.</p></div>;
    }

    return (
        <>
            <div className="overflow-x-auto">
                <div className="grid min-w-[900px] grid-cols-6 gap-3">
                    {statusColumns.map((col) => {
                        const colLeads = leadsByStatus(col.key);
                        const total = columnTotal(col.key);
                        const staleCount = colLeads.filter((l) => l.stale_level === 'stale').length;

                        return (
                            <div
                                key={col.key}
                                className={`flex flex-col rounded-lg border border-t-2 bg-muted/30 ${col.color}`}
                                onDragOver={handleDragOver}
                                onDrop={() => handleDrop(col.key)}
                            >
                                <div className="px-3 py-2">
                                    <div className="flex items-center justify-between">
                                        <h3 className="text-sm font-medium">{col.label}</h3>
                                        <div className="flex items-center gap-1">
                                            {staleCount > 0 && (
                                                <span className="flex items-center gap-0.5 text-[10px] font-medium text-red-600" title={`${staleCount} stale`}>
                                                    <AlertTriangle className="size-3" />{staleCount}
                                                </span>
                                            )}
                                            <span className="text-xs text-muted-foreground">{colLeads.length}</span>
                                        </div>
                                    </div>
                                    {total > 0 && <p className="text-xs text-muted-foreground">{formatCurrency(total, colLeads[0]?.currency ?? 'IDR')}</p>}
                                </div>
                                <div className="flex flex-1 flex-col gap-1.5 p-1.5">
                                    {colLeads.map((lead) => (
                                        <div
                                            key={lead.id}
                                            draggable
                                            onDragStart={() => handleDragStart(lead)}
                                            onClick={() => router.visit(show(lead.id).url)}
                                            className={`group relative cursor-grab rounded-md border bg-card p-2.5 shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing ${staleBorderClass(lead.stale_level)}`}
                                        >
                                            <div className="flex items-start justify-between gap-1">
                                                <span className="text-sm font-medium leading-snug">{lead.company_name}</span>
                                                <div className="flex shrink-0 items-center gap-1">
                                                    <button
                                                        type="button"
                                                        className="opacity-0 transition-opacity group-hover:opacity-100"
                                                        onClick={(e) => { e.stopPropagation(); setQuickLogLeadId(quickLogLeadId === lead.id ? null : lead.id); }}
                                                        title="Quick log"
                                                    >
                                                        <Plus className="size-3.5 text-muted-foreground hover:text-foreground" />
                                                    </button>
                                                    <GripVertical className="size-3.5 text-muted-foreground opacity-0 group-hover:opacity-100" />
                                                </div>
                                            </div>

                                            {lead.contact_name && <p className="mt-0.5 text-xs text-muted-foreground">{lead.contact_name}</p>}

                                            {/* Next action suggestion */}
                                            {lead.next_action && (
                                                <div className={`mt-1.5 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                                                    lead.next_action.type === 'urgent' ? 'bg-red-50 text-red-700' :
                                                    lead.next_action.type === 'warning' ? 'bg-orange-50 text-orange-700' :
                                                    'bg-blue-50 text-blue-700'
                                                }`}>
                                                    {lead.next_action.action}
                                                </div>
                                            )}

                                            <div className="mt-2 flex flex-wrap items-center gap-1">
                                                {lead.source && (
                                                    <span className="inline-flex items-center rounded-full bg-violet-50 px-1.5 py-0.5 text-[10px] font-medium capitalize text-violet-700 ring-1 ring-inset ring-violet-700/10">
                                                        {lead.source.replace('_', ' ')}
                                                    </span>
                                                )}
                                                {lead.lead_score != null && (
                                                    <span className={`inline-flex size-5 items-center justify-center rounded-full text-[10px] font-bold text-white ${scoreColor(lead.lead_score)}`}>
                                                        {lead.lead_score}
                                                    </span>
                                                )}
                                                {lead.win_probability != null && (
                                                    <span className={`text-[10px] font-semibold ${probColor(lead.win_probability)}`} title="Win probability">
                                                        {lead.win_probability}%
                                                    </span>
                                                )}
                                                {lead.proposal_viewed_at && (
                                                    <span className="inline-flex items-center gap-0.5 rounded-full bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 ring-1 ring-inset ring-purple-700/10" title="Proposal viewed">
                                                        <Eye className="size-2.5" />
                                                    </span>
                                                )}
                                                {lead.stale_level === 'stale' && (
                                                    <span className="inline-flex items-center gap-0.5 rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-medium text-red-700 ring-1 ring-inset ring-red-600/10">
                                                        <AlertTriangle className="size-2.5" />{lead.stale_days}d
                                                    </span>
                                                )}
                                                {lead.stale_level === 'warning' && (
                                                    <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-50 px-1.5 py-0.5 text-[10px] font-medium text-orange-700 ring-1 ring-inset ring-orange-600/20">
                                                        <AlertTriangle className="size-2.5" />{lead.stale_days}d
                                                    </span>
                                                )}
                                                {(lead.overdue_follow_ups ?? 0) > 0 && (
                                                    <span className="inline-flex items-center gap-0.5 rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-medium text-red-700 ring-1 ring-inset ring-red-600/10">
                                                        <CalendarClock className="size-2.5" />{lead.overdue_follow_ups}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="mt-2 flex items-center justify-between">
                                                <span className="text-xs text-muted-foreground">
                                                    {lead.estimated_value ? formatCurrency(Number(lead.estimated_value), lead.currency ?? 'IDR') : '-'}
                                                </span>
                                                {lead.assignee && (
                                                    <span title={lead.assignee.name} className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[10px] font-medium text-primary ring-1 ring-background">
                                                        {lead.assignee.name.charAt(0).toUpperCase()}
                                                    </span>
                                                )}
                                            </div>

                                            {/* Quick Log Popup */}
                                            {quickLogLeadId === lead.id && (
                                                <QuickLogPopup
                                                    leadId={lead.id}
                                                    onClose={() => setQuickLogLeadId(null)}
                                                    onDone={() => { setQuickLogLeadId(null); reload(); }}
                                                />
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {winLossLead && (
                <WinLossDialog
                    status={winLossLead.status}
                    companyName={winLossLead.lead.company_name}
                    onConfirm={handleWinLossConfirm}
                    onCancel={() => setWinLossLead(null)}
                    submitting={winLossSubmitting}
                />
            )}
        </>
    );
}
