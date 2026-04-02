import type { Model } from './model';

export type Service = Model & {
    name: string;
    category: string | null;
    description: string | null;
    base_price: number | null;
    pricing_unit: string;
    status: string;
    sort_order: number;
};
