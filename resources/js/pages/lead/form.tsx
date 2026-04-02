import { router, useForm } from '@inertiajs/react';
import { AlertTriangle, LoaderCircle } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import InputError from '@/components/input-error';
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
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { FormResponse } from '@/lib/constant';
import { index, store, update } from '@/routes/backoffice/lead';
import type { Lead, LeadScore, LostReason, WonReason } from '@/types/lead';
import {
    CURRENCY_OPTIONS,
    LOST_REASON_LABELS,
    WON_REASON_LABELS,
} from '@/types/lead';
import ActivityTimeline from './partials/activity-timeline';
import EmailTemplates from './partials/email-templates';
import LeadContacts from './partials/lead-contacts';
import LeadFollowUps from './partials/lead-follow-ups';
import LeadScoreCard from './partials/lead-score-card';

type UserOption = {
    id: number;
    name: string;
};

type Props = {
    lead?: Lead;
    users?: UserOption[];
    leadScore?: LeadScore;
    wonReasons?: WonReason[];
    lostReasons?: LostReason[];
};

type Duplicate = {
    id: number;
    code: string;
    company_name: string;
    contact_name: string | null;
    status: string;
    email: string | null;
    match_type: string;
};

export default function LeadForm({ lead, users = [], leadScore }: Props) {
    const { data, setData, post, put, errors, processing } = useForm(
        lead ?? {
            code: '',
            company_name: '',
            contact_name: '',
            contact_role: '',
            email: '',
            phone: '',
            website: '',
            industry: '',
            source: '',
            status: 'inquiry',
            won_reason: '',
            lost_reason: '',
            reason_note: '',
            estimated_value: '',
            currency: 'IDR',
            notes: '',
            assigned_to: '',
        },
    );

    const [duplicates, setDuplicates] = useState<Duplicate[]>([]);
    const dupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const checkDuplicates = useCallback((companyName: string, email: string) => {
        if (lead) return; // Skip for existing leads
        if (dupTimer.current) clearTimeout(dupTimer.current);
        dupTimer.current = setTimeout(async () => {
            if ((!companyName || companyName.length < 3) && (!email || email.length < 5)) {
                setDuplicates([]);
                return;
            }
            try {
                const res = await fetch('/backoffice/lead/check-duplicate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '', Accept: 'application/json' },
                    body: JSON.stringify({ company_name: companyName, email }),
                });
                if (res.ok) {
                    const json = await res.json();
                    setDuplicates(json.duplicates ?? []);
                }
            } catch { /* ignore */ }
        }, 500);
    }, [lead]);

    useEffect(() => {
        checkDuplicates(data.company_name, data.email ?? '');
    }, [data.company_name, data.email, checkDuplicates]);

    const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (lead) {
            put(update(lead.id).url, FormResponse);
        } else {
            post(store().url, FormResponse);
        }
    };

    return (
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm">
            <h1 className="text-xl font-semibold">
                {lead ? 'Edit Lead' : 'New Lead'}
            </h1>
            <form onSubmit={onSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Code</Label>
                        <Input
                            value={data.code}
                            onChange={(e) => setData('code', e.target.value)}
                            placeholder="LD-0001"
                        />
                        <InputError message={errors?.code} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Company Name</Label>
                        <Input
                            value={data.company_name}
                            onChange={(e) => setData('company_name', e.target.value)}
                        />
                        <InputError message={errors?.company_name} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Contact Name</Label>
                        <Input
                            value={data.contact_name ?? ''}
                            onChange={(e) => setData('contact_name', e.target.value)}
                        />
                        <InputError message={errors?.contact_name} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Contact Role</Label>
                        <Input
                            value={data.contact_role ?? ''}
                            onChange={(e) => setData('contact_role', e.target.value)}
                            placeholder="e.g. Marketing Director"
                        />
                        <InputError message={errors?.contact_role} />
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

                {/* Duplicate Warning */}
                {!lead && duplicates.length > 0 && (
                    <div className="rounded-lg border border-orange-200 bg-orange-50/50 p-3">
                        <div className="mb-2 flex items-center gap-2">
                            <AlertTriangle className="size-4 text-orange-600" />
                            <span className="text-sm font-medium text-orange-700">Possible duplicate{duplicates.length > 1 ? 's' : ''} found</span>
                        </div>
                        <div className="space-y-1">
                            {duplicates.map((dup) => (
                                <button
                                    key={dup.id}
                                    type="button"
                                    className="flex w-full items-center gap-2 rounded border bg-white px-2 py-1 text-left text-sm hover:bg-orange-50"
                                    onClick={() => router.visit(`/backoffice/lead/${dup.id}`)}
                                >
                                    <span className="font-medium">{dup.company_name}</span>
                                    <span className="text-xs text-muted-foreground">({dup.code})</span>
                                    {dup.contact_name && <span className="text-xs text-muted-foreground">· {dup.contact_name}</span>}
                                    <span className="ml-auto rounded bg-orange-100 px-1.5 py-0.5 text-[10px] capitalize text-orange-700">
                                        {dup.match_type === 'company_name' ? 'name match' : 'email match'}
                                    </span>
                                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] capitalize text-muted-foreground">
                                        {dup.status.replace('_', ' ')}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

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
                        <Label>Industry</Label>
                        <Input
                            value={data.industry ?? ''}
                            onChange={(e) => setData('industry', e.target.value)}
                        />
                        <InputError message={errors?.industry} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                    <div className="flex flex-col gap-1.5">
                        <Label>Source</Label>
                        <Select
                            value={data.source ?? ''}
                            onValueChange={(value) => setData('source', value)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select source" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="referral">Referral</SelectItem>
                                <SelectItem value="organic">Organic</SelectItem>
                                <SelectItem value="ads">Ads</SelectItem>
                                <SelectItem value="cold_outreach">Cold Outreach</SelectItem>
                                <SelectItem value="social_media">Social Media</SelectItem>
                                <SelectItem value="other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.source} />
                    </div>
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
                                <SelectItem value="inquiry">Inquiry</SelectItem>
                                <SelectItem value="qualified">Qualified</SelectItem>
                                <SelectItem value="proposal_sent">Proposal Sent</SelectItem>
                                <SelectItem value="negotiating">Negotiating</SelectItem>
                                <SelectItem value="won">Won</SelectItem>
                                <SelectItem value="lost">Lost</SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.status} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Currency</Label>
                        <Select
                            value={data.currency ?? 'IDR'}
                            onValueChange={(value) => setData('currency', value)}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {CURRENCY_OPTIONS.map((opt) => (
                                    <SelectItem key={opt.value} value={opt.value}>
                                        {opt.value}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.currency} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Estimated Value</Label>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={data.estimated_value ?? ''}
                            onChange={(e) => setData('estimated_value', e.target.value as any)}
                        />
                        <InputError message={errors?.estimated_value} />
                    </div>
                </div>

                {/* Win/Loss Reason display (read-only context) */}
                {lead && (lead.status === 'won' || lead.status === 'lost') && (
                    <div className={`rounded-lg border p-3 ${lead.status === 'won' ? 'border-green-200 bg-green-50/50' : 'border-red-200 bg-red-50/50'}`}>
                        <div className="flex items-center gap-2">
                            <span className={`text-sm font-medium ${lead.status === 'won' ? 'text-green-700' : 'text-red-700'}`}>
                                {lead.status === 'won' ? 'Won' : 'Lost'} Reason:
                            </span>
                            <span className="text-sm">
                                {lead.status === 'won' && lead.won_reason
                                    ? WON_REASON_LABELS[lead.won_reason]
                                    : lead.status === 'lost' && lead.lost_reason
                                      ? LOST_REASON_LABELS[lead.lost_reason]
                                      : 'Not specified'}
                            </span>
                        </div>
                        {lead.reason_note && (
                            <p className="mt-1 text-xs text-muted-foreground">{lead.reason_note}</p>
                        )}
                    </div>
                )}

                <div className="flex flex-col gap-1.5">
                    <Label>Assigned To</Label>
                    <Select
                        value={data.assigned_to ? String(data.assigned_to) : ''}
                        onValueChange={(value) => setData('assigned_to', value as any)}
                    >
                        <SelectTrigger>
                            <SelectValue placeholder="Select team member" />
                        </SelectTrigger>
                        <SelectContent>
                            {users.map((user) => (
                                <SelectItem key={user.id} value={String(user.id)}>
                                    {user.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <InputError message={errors?.assigned_to} />
                </div>

                <div className="flex flex-col gap-1.5">
                    <Label>Notes</Label>
                    <Textarea
                        rows={3}
                        value={data.notes ?? ''}
                        onChange={(e) => setData('notes', e.target.value)}
                        placeholder="Notes about this lead..."
                    />
                    <InputError message={errors?.notes} />
                </div>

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

            {lead && leadScore && <LeadScoreCard leadScore={leadScore} />}
            {lead && <LeadContacts leadId={lead.id} />}
            {lead && <LeadFollowUps leadId={lead.id} users={users} />}
            {lead && <EmailTemplates leadId={lead.id} />}
            {lead && <ActivityTimeline leadId={lead.id} />}
        </div>
    );
}

LeadForm.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
