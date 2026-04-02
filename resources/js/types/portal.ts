import type { Model } from './model';

export type PortalClient = {
    name: string;
    contact_person: string | null;
};

export type PortalProject = {
    id: number;
    code: string;
    name: string;
    status: string;
    start_date: string | null;
    due_date: string | null;
    completed_at: string | null;
    total_tasks: number;
    done_tasks: number;
    progress_percent: number;
    milestones_count: number;
};

export type PortalMilestone = {
    id: number;
    name: string;
    description: string | null;
    status: string;
    start_date: string | null;
    due_date: string | null;
    completed_at: string | null;
    approved_at: string | null;
    revision_requested_at: string | null;
    approved_by: string | null;
    revision_count: number;
    total_tasks: number;
    done_tasks: number;
    progress_percent: number;
    client_comments: ClientComment[];
};

export type ClientComment = Model & {
    milestone_id: number;
    client_id: number;
    body: string;
    client?: {
        id: number;
        name: string;
    };
};

export type PortalInvoice = {
    id: number;
    code: string;
    token: string;
    title: string;
    status: string;
    issue_date: string | null;
    due_date: string | null;
    total: number;
    is_overdue: boolean;
};

export type PortalProposal = {
    id: number;
    code: string;
    token: string;
    title: string;
    status: string;
    valid_until: string | null;
    total: number;
    created_at: string;
};
