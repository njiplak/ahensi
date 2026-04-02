import type { Model } from './model';

export type Subtask = Model & {
    task_id: number;
    name: string;
    is_completed: boolean;
    sort_order: number;
};
