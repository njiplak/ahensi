import type { Model } from './model';

export type DependencyType = 'blocking' | 'waiting_on';

export type TaskDependency = Model & {
    task_id: number;
    dependency_id: number;
    type: DependencyType;
};

export type DependencyTask = {
    id: number;
    name: string;
    status: string;
    pivot?: {
        type: DependencyType;
    };
};
