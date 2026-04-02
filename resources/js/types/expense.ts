import type { Model } from './model';

export type Expense = Model & {
    project_id: number | null;
    client_id: number | null;
    category: string;
    title: string;
    description: string | null;
    amount: number;
    date: string;
    is_billable: boolean;
    vendor_name: string | null;
    payment_method: string | null;
    payment_reference: string | null;
    notes: string | null;
    created_by: number | null;
    project?: { id: number; name: string; code: string } | null;
    client?: { id: number; name: string } | null;
};
