export type ProfitableProject = {
    id: number;
    code: string;
    name: string;
    client_name: string | null;
    status: string;
    type: string;
    revenue: number;
    cost: number;
    profit: number;
    margin_percent: number;
    total_hours: number;
    billable_hours: number;
};

export type UtilizationMember = {
    id: number;
    name: string;
    job_title: string | null;
    department: string | null;
    capacity: number;
    total_hours: number;
    billable_hours: number;
    non_billable_hours: number;
    utilization_percent: number;
    billable_percent: number;
};

export type UtilizationSummary = {
    total_capacity: number;
    total_actual: number;
    total_billable: number;
    avg_utilization: number;
    avg_billable_percent: number;
    target_benchmark: number;
    member_count: number;
};

export type BudgetProject = {
    id: number;
    code: string;
    name: string;
    client_name: string | null;
    status: string;
    budget_amount: number | null;
    estimated_hours: number | null;
    actual_cost: number;
    actual_hours: number;
    budget_remaining: number | null;
    hours_remaining: number | null;
    budget_percent: number | null;
    hours_percent: number | null;
};
