import type { Model } from './model';
import type { Project } from './project';

export type Milestone = Model & {
    project_id: number;
    name: string;
    description: string | null;
    amount: number | null;
    status: string;
    sort_order: number;
    start_date: string | null;
    due_date: string | null;
    completed_at: string | null;
    invoice_id: number | null;
    project?: Project;
};
