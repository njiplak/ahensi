import type { Model } from './model';

export type ProjectMember = Model & {
    project_id: number;
    user_id: number;
    role: string;
    hourly_rate: string | null;
    planned_hours_per_week: number | null;
    joined_at: string | null;
    user?: {
        id: number;
        name: string;
        email: string;
        job_title: string | null;
        department: string | null;
        capacity_hours_per_week: number;
    };
    actual_hours_this_week?: number;
    actual_hours_total?: number;
};
