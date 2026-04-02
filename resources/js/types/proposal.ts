import type { Model } from './model';

export type ProposalItem = Model & {
    proposal_id: number;
    service_id: number | null;
    title: string;
    description: string | null;
    quantity: number;
    unit: string;
    unit_price: number;
    estimated_hours: number | null;
    cost_rate: number | null;
    sort_order: number;
};

export type ProposalVersion = Model & {
    proposal_id: number;
    version: number;
    snapshot: {
        title: string;
        summary: string | null;
        status: string;
        valid_until: string | null;
        terms: string | null;
        notes: string | null;
        discount_type: string;
        discount_value: number;
        tax_rate: number;
        subtotal: number;
        discount_amount: number;
        tax_amount: number;
        total: number;
        total_estimated_hours: number;
        total_estimated_cost: number;
        items: {
            title: string;
            description: string | null;
            quantity: number;
            unit: string;
            unit_price: number;
            estimated_hours: number | null;
            cost_rate: number | null;
        }[];
    };
    notes: string | null;
    created_by: number | null;
    creator?: { id: number; name: string };
};

export type Proposal = Model & {
    code: string;
    client_id: number;
    lead_id: number | null;
    token: string;
    title: string;
    summary: string | null;
    status: string;
    valid_until: string | null;
    terms: string | null;
    notes: string | null;
    discount_type: string;
    discount_value: number;
    tax_rate: number;
    currency: string;
    sent_at: string | null;
    viewed_at: string | null;
    accepted_at: string | null;
    rejected_at: string | null;
    rejection_reason: string | null;
    created_by: number | null;
    items?: ProposalItem[];
    versions?: ProposalVersion[];
    client?: { id: number; name: string };
    lead?: { id: number; company_name: string };
    project?: { id: number; name: string } | null;
    subtotal?: number;
    discount_amount?: number;
    tax_amount?: number;
    total?: number;
    total_estimated_hours?: number;
    total_estimated_cost?: number;
    estimated_margin?: number;
    estimated_margin_percentage?: number;
};
