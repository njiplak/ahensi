import type { Model } from './model';
import type { Role } from './role';

export type TeamMember = Model & {
    name: string;
    email: string;
    job_title: string | null;
    department: string | null;
    phone: string | null;
    hourly_cost_rate: string | null;
    billable_rate: string | null;
    employment_type: string;
    capacity_hours_per_week: number;
    status: string;
    joined_at: string | null;
    roles?: Role[];
};
