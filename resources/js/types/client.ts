import type { Model } from './model';

export type Client = Model & {
    code: string;
    type: string;
    name: string;
    industry: string | null;
    email: string | null;
    phone: string | null;
    website: string | null;
    address: string | null;
    city: string | null;
    contact_person: string | null;
    contact_role: string | null;
    notes: string | null;
    status: string;
    revenue_tier: string | null;
    engagement_level: string | null;
    re_engagement_sent_at: string | null;
    portal_token: string | null;
    acquired_at: string | null;
    created_by: number | null;
};
