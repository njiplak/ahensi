export type ResourceMember = {
    id: number;
    name: string;
    email: string;
    job_title: string | null;
    department: string | null;
    capacity_hours_per_week: number;
    total_allocated_hours: number;
    actual_hours: number;
    available_hours: number;
    utilization_percentage: number;
    projects: ResourceProject[];
};

export type ResourceProject = {
    project_id: number;
    project_name: string;
    project_code: string;
    role: string;
    planned_hours_per_week: number;
    actual_hours: number;
};
