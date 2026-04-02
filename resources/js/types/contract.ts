import type { Model } from './model';

export type Contract = Model & {
    code: string;
    client_id: number;
    proposal_id: number | null;
    project_id: number | null;
    token: string;
    title: string;
    scope: string | null;
    deliverables: string | null;
    timeline: string | null;
    payment_terms: string | null;
    total_value: number | null;
    status: string;
    start_date: string | null;
    end_date: string | null;
    sent_at: string | null;
    viewed_at: string | null;
    signed_at: string | null;
    signed_by: string | null;
    created_by: number | null;
    client?: { id: number; name: string };
    proposal?: { id: number; code: string; title: string } | null;
    project?: { id: number; code: string; name: string } | null;
    creator?: { id: number; name: string } | null;
};
