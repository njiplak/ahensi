export type LeadActivityType = 'note' | 'call' | 'email' | 'meeting' | 'status_change' | 'assignment_change';

export type LeadActivity = {
    id: number;
    lead_id: number;
    user_id: number | null;
    type: LeadActivityType;
    description: string;
    metadata: Record<string, unknown> | null;
    created_at: string;
    user?: { id: number; name: string };
};
