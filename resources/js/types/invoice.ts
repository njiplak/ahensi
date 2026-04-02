import type { Model } from './model';

export type InvoiceItem = Model & {
    invoice_id: number;
    service_id: number | null;
    title: string;
    description: string | null;
    quantity: number;
    unit: string;
    unit_price: number;
    sort_order: number;
};

export type Invoice = Model & {
    code: string;
    client_id: number;
    project_id: number | null;
    proposal_id: number | null;
    token: string;
    title: string;
    summary: string | null;
    status: string;
    issue_date: string | null;
    due_date: string | null;
    sent_at: string | null;
    viewed_at: string | null;
    paid_at: string | null;
    paid_amount: number | null;
    payment_method: string | null;
    payment_reference: string | null;
    discount_type: string;
    discount_value: number;
    tax_rate: number;
    bank_name: string | null;
    bank_account_name: string | null;
    bank_account_number: string | null;
    notes: string | null;
    created_by: number | null;
    items?: InvoiceItem[];
    client?: { id: number; name: string };
    project?: { id: number; name: string; code: string } | null;
    subtotal?: number;
    discount_amount?: number;
    tax_amount?: number;
    total?: number;
    is_overdue?: boolean;
};
