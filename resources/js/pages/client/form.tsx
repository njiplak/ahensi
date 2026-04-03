import { router, useForm } from '@inertiajs/react';
import { Check, CheckSquare, Copy, LoaderCircle, MessageSquare, Phone, Plus, RefreshCw, Square, Trash, TrendingUp, Users2, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { CurrencyInput } from '@/components/currency-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { jsonHeaders } from '@/lib/csrf';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { FormResponse } from '@/lib/constant';
import { index, store, update } from '@/routes/backoffice/client';
import type { Client } from '@/types/client';

type HealthScore = {
    score: number;
    on_time_delivery: number;
    payment_timeliness: number;
    revision_efficiency: number;
    engagement: number;
};

type SurveyResponse = {
    id: number;
    project_name: string | null;
    project_code: string | null;
    rating: number | null;
    feedback: string | null;
    responded_at: string | null;
    created_at: string;
};

type Props = {
    client?: Client;
    healthScore?: HealthScore;
    surveys?: SurveyResponse[];
};

function scoreColor(score: number): string {
    if (score >= 70) return 'text-green-600';
    if (score >= 40) return 'text-orange-600';
    return 'text-red-600';
}

function scoreBg(score: number): string {
    if (score >= 70) return 'bg-green-500';
    if (score >= 40) return 'bg-orange-500';
    return 'bg-red-500';
}

function HealthScoreCard({ healthScore }: { healthScore: HealthScore }) {
    const factors = [
        { label: 'On-time Delivery', value: healthScore.on_time_delivery, weight: '40%' },
        { label: 'Payment Timeliness', value: healthScore.payment_timeliness, weight: '30%' },
        { label: 'Revision Efficiency', value: healthScore.revision_efficiency, weight: '20%' },
        { label: 'Engagement', value: healthScore.engagement, weight: '10%' },
    ];

    return (
        <div className="border-t pt-4">
            <Label className="mb-3 block text-sm font-semibold">Client Health Score</Label>
            <div className="flex items-center gap-4">
                <div className={`text-3xl font-bold tabular-nums ${scoreColor(healthScore.score)}`}>
                    {healthScore.score}
                </div>
                <div className="flex-1 space-y-1.5">
                    {factors.map((f) => (
                        <div key={f.label} className="flex items-center gap-2 text-xs">
                            <span className="w-32 text-muted-foreground">{f.label} ({f.weight})</span>
                            <div className="h-1.5 flex-1 rounded-full bg-muted">
                                <div className={`h-full rounded-full ${scoreBg(f.value)}`} style={{ width: `${f.value}%` }} />
                            </div>
                            <span className="w-8 text-right tabular-nums">{f.value}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

function SurveyList({ surveys }: { surveys: SurveyResponse[] }) {
    const responded = surveys.filter((s) => s.responded_at);
    if (responded.length === 0) return null;

    const avgRating = responded.reduce((sum, s) => sum + (s.rating ?? 0), 0) / responded.length;

    return (
        <div className="border-t pt-4">
            <div className="mb-2 flex items-center justify-between">
                <Label className="text-sm font-semibold">Satisfaction Surveys</Label>
                <span className="text-sm text-muted-foreground">
                    Avg: <span className="font-medium">{avgRating.toFixed(1)}/5</span> ({responded.length} responses)
                </span>
            </div>
            <div className="space-y-2">
                {responded.slice(0, 5).map((s) => (
                    <div key={s.id} className="rounded-lg bg-muted/50 px-3 py-2 text-sm">
                        <div className="flex items-center justify-between">
                            <span className="font-medium">{s.project_name ?? 'Unknown'}</span>
                            <span className="text-yellow-500">{'★'.repeat(s.rating ?? 0)}{'☆'.repeat(5 - (s.rating ?? 0))}</span>
                        </div>
                        {s.feedback && <p className="mt-1 text-xs text-muted-foreground">{s.feedback}</p>}
                    </div>
                ))}
            </div>
        </div>
    );
}

type OnboardingItem = {
    id: number;
    name: string;
    is_completed: boolean;
    sort_order: number;
};

function OnboardingChecklist({ clientId }: { clientId: number }) {
    const [items, setItems] = useState<OnboardingItem[]>([]);
    const [newItem, setNewItem] = useState('');

    const reload = useCallback(async () => {
        const res = await fetch(`/backoffice/client/${clientId}/onboarding-item/fetch`);
        const json = await res.json();
        setItems(json.items ?? []);
    }, [clientId]);

    useEffect(() => { reload(); }, [reload]);

    const addItem = async () => {
        if (!newItem.trim()) return;
        const res = await fetch(`/backoffice/client/${clientId}/onboarding-item`, {
            method: 'POST',
            headers: jsonHeaders(),
            body: JSON.stringify({ name: newItem }),
        });
        if (res.ok) {
            setNewItem('');
            reload();
        }
    };

    const toggleItem = async (id: number) => {
        const res = await fetch(`/backoffice/client/${clientId}/onboarding-item/${id}/toggle`, {
            method: 'PATCH',
            headers: jsonHeaders(),
        });
        if (res.ok) reload();
    };

    const deleteItem = async (id: number) => {
        const res = await fetch(`/backoffice/client/${clientId}/onboarding-item/${id}`, {
            method: 'DELETE',
            headers: jsonHeaders(),
        });
        if (res.ok) reload();
    };

    const completed = items.filter((i) => i.is_completed).length;
    const percent = items.length > 0 ? Math.round((completed / items.length) * 100) : 0;

    return (
        <div className="border-t pt-4">
            <div className="mb-3 flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 font-semibold">
                    <CheckSquare className="size-4" />
                    Onboarding Checklist
                </span>
                {items.length > 0 && (
                    <span className="text-muted-foreground">
                        {completed}/{items.length} ({percent}%)
                    </span>
                )}
            </div>

            {items.length > 0 && (
                <>
                    <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                            className="h-full rounded-full bg-green-500 transition-all"
                            style={{ width: `${percent}%` }}
                        />
                    </div>
                    <div className="mb-3 space-y-1">
                        {items.map((item) => (
                            <div
                                key={item.id}
                                className="group flex items-center gap-2 rounded px-1 py-0.5 hover:bg-accent/50"
                            >
                                <button type="button" onClick={() => toggleItem(item.id)} className="shrink-0">
                                    {item.is_completed ? (
                                        <CheckSquare className="size-4 text-green-600" />
                                    ) : (
                                        <Square className="size-4 text-muted-foreground" />
                                    )}
                                </button>
                                <span className={`flex-1 text-sm ${item.is_completed ? 'text-muted-foreground line-through' : ''}`}>
                                    {item.name}
                                </span>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="size-6 shrink-0 opacity-0 group-hover:opacity-100"
                                    type="button"
                                    onClick={() => deleteItem(item.id)}
                                >
                                    <X className="size-3 text-destructive" />
                                </Button>
                            </div>
                        ))}
                    </div>
                </>
            )}

            <div className="flex gap-2">
                <Input
                    placeholder="Add onboarding step..."
                    value={newItem}
                    onChange={(e) => setNewItem(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            addItem();
                        }
                    }}
                    className="h-8 text-sm"
                />
                <Button size="sm" variant="outline" onClick={addItem} disabled={!newItem.trim()} type="button">
                    <Plus className="size-3.5" />
                </Button>
            </div>
        </div>
    );
}

function PortalLinkSection({ clientId, initialToken }: { clientId: number; initialToken: string | null }) {
    const [portalToken, setPortalToken] = useState(initialToken);
    const [generating, setGenerating] = useState(false);
    const [copied, setCopied] = useState(false);

    const portalUrl = portalToken ? `${window.location.origin}/portal/${portalToken}` : null;

    const generateOrRegenerate = async () => {
        setGenerating(true);
        try {
            const res = await fetch(`/backoffice/client/${clientId}/regenerate-token`, {
                method: 'POST',
                headers: jsonHeaders(),
            });
            if (res.ok) {
                const json = await res.json();
                setPortalToken(json.portal_token);
                toast.success(portalToken ? 'Portal link regenerated.' : 'Portal link generated.');
            } else {
                toast.error('Failed to generate portal link.');
            }
        } finally {
            setGenerating(false);
        }
    };

    const copyUrl = () => {
        if (!portalUrl) return;
        navigator.clipboard.writeText(portalUrl);
        setCopied(true);
        toast.success('Portal URL copied.');
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="border-t pt-4">
            <Label className="mb-2 block text-sm font-semibold">Client Portal</Label>
            {portalUrl ? (
                <div className="flex flex-col gap-2 sm:flex-row">
                    <Input value={portalUrl} readOnly className="flex-1 text-sm" />
                    <Button type="button" variant="outline" size="sm" onClick={copyUrl}>
                        {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
                        {copied ? 'Copied' : 'Copy'}
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={generateOrRegenerate} disabled={generating}>
                        {generating ? <LoaderCircle className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                        Regenerate
                    </Button>
                </div>
            ) : (
                <Button type="button" variant="outline" size="sm" onClick={generateOrRegenerate} disabled={generating}>
                    {generating ? <LoaderCircle className="size-4 animate-spin" /> : null}
                    Generate Portal Link
                </Button>
            )}
            <p className="mt-1.5 text-xs text-muted-foreground">
                Share this link with the client to give them read-only access to their projects, invoices, and proposals.
            </p>
        </div>
    );
}

// ---- Communication Log ----
type CommItem = { id: number; type: string; subject: string; description: string | null; contact_person: string | null; occurred_at: string; user?: { id: number; name: string } };
const commTypeIcons: Record<string, string> = { email: '✉', call: '📞', meeting: '🤝', note: '📝' };

function CommunicationLog({ clientId }: { clientId: number }) {
    const [items, setItems] = useState<CommItem[]>([]);
    const [form, setForm] = useState({ type: 'note', subject: '', description: '', contact_person: '', occurred_at: new Date().toISOString().split('T')[0] });
    const [show, setShow] = useState(false);

    const reload = useCallback(async () => {
        const res = await fetch(`/backoffice/client/${clientId}/communication`);
        if (res.ok) { const json = await res.json(); setItems(json.items ?? []); }
    }, [clientId]);
    useEffect(() => { reload(); }, [reload]);

    const add = async () => {
        if (!form.subject.trim()) return;
        const res = await fetch(`/backoffice/client/${clientId}/communication`, { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(form) });
        if (res.ok) { setForm({ type: 'note', subject: '', description: '', contact_person: '', occurred_at: new Date().toISOString().split('T')[0] }); setShow(false); reload(); toast.success('Communication logged'); }
    };

    const remove = async (id: number) => {
        await fetch(`/backoffice/client/${clientId}/communication/${id}`, { method: 'DELETE', headers: jsonHeaders() });
        reload();
    };

    return (
        <div className="border-t pt-4">
            <div className="mb-3 flex items-center justify-between">
                <Label className="flex items-center gap-1.5 text-sm font-semibold"><MessageSquare className="size-4" /> Communication Log</Label>
                <Button type="button" variant="outline" size="sm" onClick={() => setShow(!show)}><Plus className="size-3.5" /> Log</Button>
            </div>
            {show && (
                <div className="mb-3 space-y-2 rounded-lg border p-3">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                            <SelectTrigger className="text-sm"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="email">Email</SelectItem>
                                <SelectItem value="call">Call</SelectItem>
                                <SelectItem value="meeting">Meeting</SelectItem>
                                <SelectItem value="note">Note</SelectItem>
                            </SelectContent>
                        </Select>
                        <Input placeholder="Subject" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="text-sm" />
                        <Input placeholder="Contact" value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="text-sm" />
                        <Input type="date" value={form.occurred_at} onChange={(e) => setForm({ ...form, occurred_at: e.target.value })} className="text-sm" />
                    </div>
                    <Textarea rows={2} placeholder="Details..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="text-sm" />
                    <Button type="button" size="sm" onClick={add} disabled={!form.subject.trim()}>Save</Button>
                </div>
            )}
            {items.length > 0 && (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {items.slice(0, 10).map((c) => (
                        <div key={c.id} className="group flex items-start gap-2 rounded px-2 py-1.5 hover:bg-accent/50 text-sm">
                            <span className="mt-0.5">{commTypeIcons[c.type] ?? '📝'}</span>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="font-medium truncate">{c.subject}</span>
                                    <span className="text-xs text-muted-foreground">{new Date(c.occurred_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</span>
                                </div>
                                {c.description && <p className="text-xs text-muted-foreground truncate">{c.description}</p>}
                            </div>
                            <Button type="button" variant="ghost" size="icon" className="size-6 opacity-0 group-hover:opacity-100 shrink-0" onClick={() => remove(c.id)}>
                                <X className="size-3 text-destructive" />
                            </Button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ---- Upsell/Cross-sell ----
type UpsellItem = { id: number; title: string; description: string | null; estimated_value: number | null; status: string; service?: { id: number; name: string } | null; user?: { id: number; name: string } | null };
const upsellStatusColors: Record<string, string> = { identified: 'bg-blue-50 text-blue-700', proposed: 'bg-purple-50 text-purple-700', won: 'bg-green-50 text-green-700', lost: 'bg-red-50 text-red-700' };

function UpsellSection({ clientId }: { clientId: number }) {
    const [items, setItems] = useState<UpsellItem[]>([]);
    const [form, setForm] = useState({ title: '', description: '', estimated_value: '', status: 'identified' });
    const [show, setShow] = useState(false);

    const reload = useCallback(async () => {
        const res = await fetch(`/backoffice/client/${clientId}/upsell`);
        if (res.ok) { const json = await res.json(); setItems(json.items ?? []); }
    }, [clientId]);
    useEffect(() => { reload(); }, [reload]);

    const add = async () => {
        if (!form.title.trim()) return;
        const res = await fetch(`/backoffice/client/${clientId}/upsell`, { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(form) });
        if (res.ok) { setForm({ title: '', description: '', estimated_value: '', status: 'identified' }); setShow(false); reload(); toast.success('Opportunity added'); }
    };

    const updateStatus = async (id: number, status: string) => {
        await fetch(`/backoffice/client/${clientId}/upsell/${id}`, { method: 'PATCH', headers: jsonHeaders(), body: JSON.stringify({ status }) });
        reload();
    };

    const remove = async (id: number) => {
        await fetch(`/backoffice/client/${clientId}/upsell/${id}`, { method: 'DELETE', headers: jsonHeaders() });
        reload();
    };

    const fmtCurrency = (v: number | null) => v ? new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(v) : '-';

    return (
        <div className="border-t pt-4">
            <div className="mb-3 flex items-center justify-between">
                <Label className="flex items-center gap-1.5 text-sm font-semibold"><TrendingUp className="size-4" /> Upsell / Cross-sell</Label>
                <Button type="button" variant="outline" size="sm" onClick={() => setShow(!show)}><Plus className="size-3.5" /> Add</Button>
            </div>
            {show && (
                <div className="mb-3 space-y-2 rounded-lg border p-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <Input placeholder="Opportunity title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="text-sm" />
                        <CurrencyInput placeholder="Est. value" value={form.estimated_value} onValueChange={(v) => setForm({ ...form, estimated_value: String(v) })} className="text-sm" />
                        <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                            <SelectTrigger className="text-sm"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="identified">Identified</SelectItem>
                                <SelectItem value="proposed">Proposed</SelectItem>
                                <SelectItem value="won">Won</SelectItem>
                                <SelectItem value="lost">Lost</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <Textarea rows={2} placeholder="Description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="text-sm" />
                    <Button type="button" size="sm" onClick={add} disabled={!form.title.trim()}>Save</Button>
                </div>
            )}
            {items.length > 0 && (
                <div className="space-y-1.5">
                    {items.map((item) => (
                        <div key={item.id} className="group flex items-center gap-2 rounded px-2 py-1.5 hover:bg-accent/50 text-sm">
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="font-medium truncate">{item.title}</span>
                                    <span className="text-xs text-muted-foreground">{fmtCurrency(item.estimated_value)}</span>
                                </div>
                            </div>
                            <Select value={item.status} onValueChange={(v) => updateStatus(item.id, v)}>
                                <SelectTrigger className={`h-6 w-24 text-xs ${upsellStatusColors[item.status] ?? ''}`}><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="identified">Identified</SelectItem>
                                    <SelectItem value="proposed">Proposed</SelectItem>
                                    <SelectItem value="won">Won</SelectItem>
                                    <SelectItem value="lost">Lost</SelectItem>
                                </SelectContent>
                            </Select>
                            <Button type="button" variant="ghost" size="icon" className="size-6 opacity-0 group-hover:opacity-100" onClick={() => remove(item.id)}>
                                <X className="size-3 text-destructive" />
                            </Button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ---- Referral Tracking ----
type ReferralItem = { id: number; referred_name: string; status: string; reward_notes: string | null; notes: string | null; referred_client?: { id: number; name: string } | null; referred_lead?: { id: number; company_name: string } | null };
const refStatusColors: Record<string, string> = { pending: 'bg-yellow-50 text-yellow-700', converted: 'bg-green-50 text-green-700', lost: 'bg-red-50 text-red-700' };

function ReferralSection({ clientId }: { clientId: number }) {
    const [items, setItems] = useState<ReferralItem[]>([]);
    const [form, setForm] = useState({ referred_name: '', status: 'pending', notes: '' });
    const [show, setShow] = useState(false);

    const reload = useCallback(async () => {
        const res = await fetch(`/backoffice/client/${clientId}/referral`);
        if (res.ok) { const json = await res.json(); setItems(json.items ?? []); }
    }, [clientId]);
    useEffect(() => { reload(); }, [reload]);

    const add = async () => {
        if (!form.referred_name.trim()) return;
        const res = await fetch(`/backoffice/client/${clientId}/referral`, { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(form) });
        if (res.ok) { setForm({ referred_name: '', status: 'pending', notes: '' }); setShow(false); reload(); toast.success('Referral added'); }
    };

    const updateStatus = async (id: number, status: string) => {
        await fetch(`/backoffice/client/${clientId}/referral/${id}`, { method: 'PATCH', headers: jsonHeaders(), body: JSON.stringify({ status }) });
        reload();
    };

    const remove = async (id: number) => {
        await fetch(`/backoffice/client/${clientId}/referral/${id}`, { method: 'DELETE', headers: jsonHeaders() });
        reload();
    };

    return (
        <div className="border-t pt-4">
            <div className="mb-3 flex items-center justify-between">
                <Label className="flex items-center gap-1.5 text-sm font-semibold"><Users2 className="size-4" /> Referrals</Label>
                <Button type="button" variant="outline" size="sm" onClick={() => setShow(!show)}><Plus className="size-3.5" /> Add</Button>
            </div>
            {show && (
                <div className="mb-3 space-y-2 rounded-lg border p-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <Input placeholder="Referred company/person" value={form.referred_name} onChange={(e) => setForm({ ...form, referred_name: e.target.value })} className="text-sm" />
                        <Input placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="text-sm" />
                    </div>
                    <Button type="button" size="sm" onClick={add} disabled={!form.referred_name.trim()}>Save</Button>
                </div>
            )}
            {items.length > 0 && (
                <div className="space-y-1.5">
                    {items.map((item) => (
                        <div key={item.id} className="group flex items-center gap-2 rounded px-2 py-1.5 hover:bg-accent/50 text-sm">
                            <span className="flex-1 font-medium truncate">{item.referred_name}</span>
                            {item.notes && <span className="text-xs text-muted-foreground truncate max-w-32">{item.notes}</span>}
                            <Select value={item.status} onValueChange={(v) => updateStatus(item.id, v)}>
                                <SelectTrigger className={`h-6 w-24 text-xs ${refStatusColors[item.status] ?? ''}`}><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="pending">Pending</SelectItem>
                                    <SelectItem value="converted">Converted</SelectItem>
                                    <SelectItem value="lost">Lost</SelectItem>
                                </SelectContent>
                            </Select>
                            <Button type="button" variant="ghost" size="icon" className="size-6 opacity-0 group-hover:opacity-100" onClick={() => remove(item.id)}>
                                <X className="size-3 text-destructive" />
                            </Button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

// ---- Account Reviews ----
type ReviewItem = { id: number; period: string; content: Record<string, string>; notes: string | null; user?: { id: number; name: string } | null; template?: { id: number; name: string } | null; created_at: string };
type ReviewTemplate = { id: number; name: string; sections: string[] };

function AccountReviewSection({ clientId }: { clientId: number }) {
    const [items, setItems] = useState<ReviewItem[]>([]);
    const [templates, setTemplates] = useState<ReviewTemplate[]>([]);
    const [form, setForm] = useState<{ template_id: string; period: string; content: Record<string, string>; notes: string }>({ template_id: '', period: '', content: {}, notes: '' });
    const [show, setShow] = useState(false);
    const [expanded, setExpanded] = useState<number | null>(null);

    const reload = useCallback(async () => {
        const res = await fetch(`/backoffice/client/${clientId}/review`);
        if (res.ok) { const json = await res.json(); setItems(json.items ?? []); setTemplates(json.templates ?? []); }
    }, [clientId]);
    useEffect(() => { reload(); }, [reload]);

    const selectTemplate = (tid: string) => {
        setForm({ ...form, template_id: tid, content: {} });
        const tmpl = templates.find((t) => String(t.id) === tid);
        if (tmpl) {
            const c: Record<string, string> = {};
            tmpl.sections.forEach((s) => { c[s] = ''; });
            setForm((prev) => ({ ...prev, template_id: tid, content: c }));
        }
    };

    const add = async () => {
        if (!form.period.trim()) return;
        const res = await fetch(`/backoffice/client/${clientId}/review`, { method: 'POST', headers: jsonHeaders(), body: JSON.stringify(form) });
        if (res.ok) { setForm({ template_id: '', period: '', content: {}, notes: '' }); setShow(false); reload(); toast.success('Review saved'); }
    };

    const remove = async (id: number) => {
        await fetch(`/backoffice/client/${clientId}/review/${id}`, { method: 'DELETE', headers: jsonHeaders() });
        reload();
    };

    return (
        <div className="border-t pt-4">
            <div className="mb-3 flex items-center justify-between">
                <Label className="text-sm font-semibold">Account Reviews (QBR)</Label>
                <Button type="button" variant="outline" size="sm" onClick={() => setShow(!show)}><Plus className="size-3.5" /> New Review</Button>
            </div>
            {show && (
                <div className="mb-3 space-y-2 rounded-lg border p-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <Input placeholder="Period (e.g. Q1 2026)" value={form.period} onChange={(e) => setForm({ ...form, period: e.target.value })} className="text-sm" />
                        {templates.length > 0 && (
                            <Select value={form.template_id} onValueChange={selectTemplate}>
                                <SelectTrigger className="text-sm"><SelectValue placeholder="Use template" /></SelectTrigger>
                                <SelectContent>
                                    {templates.map((t) => <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        )}
                    </div>
                    {Object.keys(form.content).length > 0 && (
                        <div className="space-y-2">
                            {Object.entries(form.content).map(([section, value]) => (
                                <div key={section}>
                                    <Label className="text-xs text-muted-foreground">{section}</Label>
                                    <Textarea rows={2} value={value} onChange={(e) => setForm({ ...form, content: { ...form.content, [section]: e.target.value } })} className="text-sm" />
                                </div>
                            ))}
                        </div>
                    )}
                    {Object.keys(form.content).length === 0 && (
                        <Textarea rows={3} placeholder="Review content..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="text-sm" />
                    )}
                    <Button type="button" size="sm" onClick={add} disabled={!form.period.trim()}>Save Review</Button>
                </div>
            )}
            {items.length > 0 && (
                <div className="space-y-1.5">
                    {items.map((item) => (
                        <div key={item.id} className="rounded-lg border">
                            <button type="button" className="flex w-full items-center justify-between p-2.5 text-left text-sm hover:bg-accent/30" onClick={() => setExpanded(expanded === item.id ? null : item.id)}>
                                <div className="flex items-center gap-2">
                                    <span className="font-medium">{item.period}</span>
                                    {item.template && <span className="text-xs text-muted-foreground">({item.template.name})</span>}
                                </div>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <span>{item.user?.name}</span>
                                    <span>{new Date(item.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                                </div>
                            </button>
                            {expanded === item.id && (
                                <div className="border-t px-3 py-2 text-sm">
                                    {Object.entries(item.content).map(([k, v]) => (
                                        <div key={k} className="mb-2">
                                            <p className="text-xs font-medium text-muted-foreground">{k}</p>
                                            <p className="whitespace-pre-wrap">{v as string}</p>
                                        </div>
                                    ))}
                                    {item.notes && <p className="text-xs text-muted-foreground mt-1">{item.notes}</p>}
                                    <Button type="button" variant="ghost" size="sm" className="mt-1 text-destructive" onClick={() => remove(item.id)}>
                                        <Trash className="size-3" /> Delete
                                    </Button>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default function ClientForm({ client, healthScore, surveys }: Props) {
    const { data, setData, post, put, errors, processing } = useForm(
        client ?? {
            code: '',
            type: 'company',
            name: '',
            industry: '',
            email: '',
            phone: '',
            website: '',
            address: '',
            city: '',
            contact_person: '',
            contact_role: '',
            notes: '',
            status: 'active',
            revenue_tier: '',
            engagement_level: '',
            acquired_at: '',
        },
    );

    const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (client) {
            put(update(client.id).url, FormResponse);
        } else {
            post(store().url, FormResponse);
        }
    };

    return (
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm">
            <h1 className="text-xl font-semibold">
                {client ? 'Edit Client' : 'New Client'}
            </h1>
            <form onSubmit={onSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Code</Label>
                        <Input
                            value={data.code}
                            onChange={(e) => setData('code', e.target.value)}
                            placeholder="CLT-0001"
                        />
                        <InputError message={errors?.code} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Type</Label>
                        <Select
                            value={data.type}
                            onValueChange={(value) => setData('type', value)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="company">Company</SelectItem>
                                <SelectItem value="individual">Individual</SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.type} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Name</Label>
                        <Input
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                        />
                        <InputError message={errors?.name} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Industry</Label>
                        <Input
                            value={data.industry ?? ''}
                            onChange={(e) => setData('industry', e.target.value)}
                        />
                        <InputError message={errors?.industry} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Email</Label>
                        <Input
                            type="email"
                            value={data.email ?? ''}
                            onChange={(e) => setData('email', e.target.value)}
                        />
                        <InputError message={errors?.email} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Phone</Label>
                        <Input
                            value={data.phone ?? ''}
                            onChange={(e) => setData('phone', e.target.value)}
                        />
                        <InputError message={errors?.phone} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Website</Label>
                        <Input
                            value={data.website ?? ''}
                            onChange={(e) => setData('website', e.target.value)}
                            placeholder="https://"
                        />
                        <InputError message={errors?.website} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>City</Label>
                        <Input
                            value={data.city ?? ''}
                            onChange={(e) => setData('city', e.target.value)}
                        />
                        <InputError message={errors?.city} />
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Address</Label>
                    <Textarea
                        rows={2}
                        value={data.address ?? ''}
                        onChange={(e) => setData('address', e.target.value)}
                    />
                    <InputError message={errors?.address} />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Contact Person</Label>
                        <Input
                            value={data.contact_person ?? ''}
                            onChange={(e) => setData('contact_person', e.target.value)}
                        />
                        <InputError message={errors?.contact_person} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Contact Role</Label>
                        <Input
                            value={data.contact_role ?? ''}
                            onChange={(e) => setData('contact_role', e.target.value)}
                            placeholder="e.g. Marketing Manager"
                        />
                        <InputError message={errors?.contact_role} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Status</Label>
                        <Select
                            value={data.status}
                            onValueChange={(value) => setData('status', value)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="inactive">Inactive</SelectItem>
                                <SelectItem value="archived">Archived</SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.status} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Acquired At</Label>
                        <Input
                            type="date"
                            value={data.acquired_at ?? ''}
                            onChange={(e) => setData('acquired_at', e.target.value)}
                        />
                        <InputError message={errors?.acquired_at} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Revenue Tier</Label>
                        <Select value={data.revenue_tier ?? ''} onValueChange={(v) => setData('revenue_tier', v as any)}>
                            <SelectTrigger><SelectValue placeholder="Not set" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="small">Small</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="large">Large</SelectItem>
                                <SelectItem value="enterprise">Enterprise</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Engagement Level</Label>
                        <Select value={data.engagement_level ?? ''} onValueChange={(v) => setData('engagement_level', v as any)}>
                            <SelectTrigger><SelectValue placeholder="Not set" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="at_risk">At Risk</SelectItem>
                                <SelectItem value="churned">Churned</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Notes</Label>
                    <Textarea
                        rows={3}
                        value={data.notes ?? ''}
                        onChange={(e) => setData('notes', e.target.value)}
                        placeholder="Internal notes about this client..."
                    />
                    <InputError message={errors?.notes} />
                </div>

                {client && healthScore && <HealthScoreCard healthScore={healthScore} />}
                {client && surveys && <SurveyList surveys={surveys} />}
                {client && <OnboardingChecklist clientId={client.id} />}
                {client && <CommunicationLog clientId={client.id} />}
                {client && <UpsellSection clientId={client.id} />}
                {client && <ReferralSection clientId={client.id} />}
                {client && <AccountReviewSection clientId={client.id} />}
                {client && <PortalLinkSection clientId={client.id} initialToken={client.portal_token ?? null} />}

                <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => router.visit(index().url)}
                    >
                        Cancel
                    </Button>
                    <Button type="submit" disabled={processing}>
                        {processing && (
                            <LoaderCircle className="size-4 animate-spin" />
                        )}
                        Save
                    </Button>
                </div>
            </form>
        </div>
    );
}

ClientForm.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
