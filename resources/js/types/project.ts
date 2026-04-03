import type { Client } from './client';
import type { Milestone } from './milestone';
import type { Model } from './model';
import type { ProjectStatus } from './project-status';

export type Project = Model & {
    code: string;
    client_id: number;
    proposal_id: number | null;
    name: string;
    description: string | null;
    type: string;
    status: string;
    priority: string;
    budget_amount: number | null;
    hourly_rate: number | null;
    estimated_hours: number | null;
    retainer_monthly_amount: number | null;
    retainer_hours_bank: number | null;
    retainer_rollover_enabled: boolean;
    retainer_max_rollover_hours: number | null;
    start_date: string | null;
    due_date: string | null;
    completed_at: string | null;
    created_by: number | null;
    client?: Client;
    milestones?: Milestone[];
    statuses?: ProjectStatus[];
};
