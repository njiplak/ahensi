import type { Model } from './model';

export type ProposalTemplateItem = Model & {
    proposal_template_id: number;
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

export type ProposalTemplate = Model & {
    name: string;
    description: string | null;
    category: string | null;
    terms: string | null;
    notes: string | null;
    discount_type: string;
    discount_value: number;
    tax_rate: number;
    created_by: number | null;
    items?: ProposalTemplateItem[];
    subtotal?: number;
    total_estimated_hours?: number;
};
