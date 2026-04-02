import type { Model } from './model';
import type { TeamMember } from './team';

export type TimeEntry = Model & {
    task_id: number;
    project_id: number;
    user_id: number;
    description: string | null;
    duration_minutes: number;
    is_billable: boolean;
    billable_rate: number | null;
    is_running: boolean;
    started_at: string | null;
    stopped_at: string | null;
    date: string;
    invoice_id: number | null;
    task?: { id: number; name: string };
    project?: { id: number; name: string };
    user?: TeamMember;
};
