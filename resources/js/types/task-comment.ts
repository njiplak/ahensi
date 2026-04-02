import type { Model } from './model';

export type TaskComment = Model & {
    task_id: number;
    user_id: number;
    body: string;
    user?: {
        id: number;
        name: string;
        email: string;
        job_title: string | null;
    };
};
