import type { Model } from './model';

export type LeadStatus = 'inquiry' | 'qualified' | 'proposal_sent' | 'negotiating' | 'won' | 'lost';

export type WonReason = 'referral_trust' | 'portfolio_fit' | 'price_competitive' | 'relationship' | 'technical_expertise' | 'other';
export type LostReason = 'price_too_high' | 'chose_competitor' | 'went_cold' | 'scope_mismatch' | 'timing' | 'budget_cut' | 'other';
export type ContactRole = 'decision_maker' | 'technical' | 'billing' | 'champion' | 'contact';
export type FollowUpType = 'call' | 'email' | 'meeting' | 'send_proposal' | 'other';

export type Lead = Model & {
    code: string;
    company_name: string;
    contact_name: string | null;
    contact_role: string | null;
    email: string | null;
    phone: string | null;
    website: string | null;
    industry: string | null;
    source: string | null;
    status: LeadStatus;
    won_reason: WonReason | null;
    lost_reason: LostReason | null;
    reason_note: string | null;
    estimated_value: number | null;
    currency: string;
    notes: string | null;
    assigned_to: number | null;
    created_by: number | null;
    assignee?: { id: number; name: string };
    lead_score?: number;
    activities_count?: number;
    stale_days?: number | null;
    stale_level?: 'warning' | 'stale' | null;
    overdue_follow_ups?: number;
    pending_follow_ups?: number;
    contacts?: LeadContact[];
    follow_ups?: LeadFollowUp[];
};

export type LeadScore = {
    score: number;
    estimated_value: number;
    data_completeness: number;
    source_quality: number;
    engagement: number;
    recency: number;
};

export type LeadContact = Model & {
    lead_id: number;
    name: string;
    role: ContactRole;
    email: string | null;
    phone: string | null;
    is_primary: boolean;
};

export type LeadFollowUp = Model & {
    lead_id: number;
    assigned_to: number;
    type: FollowUpType;
    note: string | null;
    due_date: string;
    completed_at: string | null;
    created_by: number | null;
    assignee?: { id: number; name: string };
    creator?: { id: number; name: string };
};

export const CURRENCY_OPTIONS = [
    { value: 'IDR', label: 'IDR - Indonesian Rupiah' },
    { value: 'USD', label: 'USD - US Dollar' },
    { value: 'SGD', label: 'SGD - Singapore Dollar' },
    { value: 'AUD', label: 'AUD - Australian Dollar' },
    { value: 'EUR', label: 'EUR - Euro' },
    { value: 'GBP', label: 'GBP - British Pound' },
    { value: 'MYR', label: 'MYR - Malaysian Ringgit' },
] as const;

export const WON_REASON_LABELS: Record<WonReason, string> = {
    referral_trust: 'Referral Trust',
    portfolio_fit: 'Portfolio Fit',
    price_competitive: 'Price Competitive',
    relationship: 'Relationship',
    technical_expertise: 'Technical Expertise',
    other: 'Other',
};

export const LOST_REASON_LABELS: Record<LostReason, string> = {
    price_too_high: 'Price Too High',
    chose_competitor: 'Chose Competitor',
    went_cold: 'Went Cold',
    scope_mismatch: 'Scope Mismatch',
    timing: 'Timing',
    budget_cut: 'Budget Cut',
    other: 'Other',
};

export const CONTACT_ROLE_LABELS: Record<ContactRole, string> = {
    decision_maker: 'Decision Maker',
    technical: 'Technical',
    billing: 'Billing',
    champion: 'Champion',
    contact: 'Contact',
};

export const FOLLOW_UP_TYPE_LABELS: Record<FollowUpType, string> = {
    call: 'Call',
    email: 'Email',
    meeting: 'Meeting',
    send_proposal: 'Send Proposal',
    other: 'Other',
};

export function formatCurrency(value: number, currency: string = 'IDR'): string {
    const locale = currency === 'IDR' ? 'id-ID' : 'en-US';
    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: currency === 'IDR' ? 0 : 2,
    }).format(value);
}
