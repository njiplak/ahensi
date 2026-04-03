import type { Milestone } from './milestone';
import type { Model } from './model';
import type { ProjectStatus } from './project-status';
import type { Subtask } from './subtask';
import type { DependencyTask } from './task-dependency';
import type { TaskComment } from './task-comment';
import type { TeamMember } from './team';
import type { TimeEntry } from './time-entry';

export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export type Task = Model & {
    project_id: number;
    milestone_id: number | null;
    name: string;
    description: string | null;
    status: TaskStatus;
    project_status_id: number | null;
    priority: TaskPriority;
    sort_order: number;
    estimated_hours: number | null;
    due_date: string | null;
    completed_at: string | null;
    created_by: number | null;
    milestone?: Milestone;
    project_status?: ProjectStatus;
    assignees?: TeamMember[];
    creator?: TeamMember;
    time_entries?: TimeEntry[];
    comments?: TaskComment[];
    subtasks?: Subtask[];
    blocked_by?: DependencyTask[];
    blocking?: DependencyTask[];
};
