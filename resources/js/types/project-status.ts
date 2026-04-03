import type { Model } from './model';

export type StatusGroup = 'not_started' | 'active' | 'done';

export type ProjectStatus = Model & {
    project_id: number;
    name: string;
    color: string;
    group: StatusGroup;
    position: number;
    is_default: boolean;
};
