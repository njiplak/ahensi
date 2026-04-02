import { Check, FileText, Key, Link2, Package, Pencil, Plus, Trash } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { jsonHeaders } from '@/lib/csrf';
import type { Project } from '@/types/project';

type HandoffItem = {
    id: number;
    category: string;
    name: string;
    value: string | null;
    is_completed: boolean;
    sort_order: number;
};

const categories = [
    { value: 'credential', label: 'Credentials', icon: Key, color: 'text-red-600 bg-red-50 ring-red-500/20' },
    { value: 'asset', label: 'Assets', icon: Package, color: 'text-blue-600 bg-blue-50 ring-blue-500/20' },
    { value: 'guide', label: 'Guides', icon: FileText, color: 'text-green-600 bg-green-50 ring-green-500/20' },
    { value: 'general', label: 'General', icon: Link2, color: 'text-gray-600 bg-gray-50 ring-gray-500/20' },
] as const;

function getCategoryConfig(category: string) {
    return categories.find((c) => c.value === category) ?? categories[3];
}

type Props = {
    project: Project;
};

export default function HandoffTab({ project }: Props) {
    const [items, setItems] = useState<HandoffItem[]>([]);
    const [adding, setAdding] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState({ category: 'general', name: '', value: '' });
    const baseUrl = `/backoffice/project/${project.id}/handoff-item`;

    const reload = useCallback(async () => {
        const res = await fetch(`${baseUrl}/fetch`);
        const json = await res.json();
        setItems(json.items ?? []);
    }, [baseUrl]);

    useEffect(() => {
        reload();
    }, [reload]);

    const resetForm = () => {
        setForm({ category: 'general', name: '', value: '' });
        setAdding(false);
        setEditingId(null);
    };

    const handleStore = async () => {
        if (!form.name.trim()) return;
        const res = await fetch(baseUrl, {
            method: 'POST',
            headers: jsonHeaders(),
            body: JSON.stringify(form),
        });
        if (res.ok) {
            toast.success('Handoff item added.');
            resetForm();
            reload();
        } else {
            const body = await res.json().catch(() => ({}));
            toast.error(body.message ?? 'Failed to add item.');
        }
    };

    const handleUpdate = async (id: number) => {
        if (!form.name.trim()) return;
        const res = await fetch(`${baseUrl}/${id}`, {
            method: 'PUT',
            headers: jsonHeaders(),
            body: JSON.stringify(form),
        });
        if (res.ok) {
            toast.success('Item updated.');
            resetForm();
            reload();
        } else {
            const body = await res.json().catch(() => ({}));
            toast.error(body.message ?? 'Failed to update item.');
        }
    };

    const handleToggle = async (id: number) => {
        const res = await fetch(`${baseUrl}/${id}/toggle`, {
            method: 'PATCH',
            headers: jsonHeaders(),
        });
        if (res.ok) {
            reload();
        } else {
            toast.error('Failed to toggle item.');
        }
    };

    const handleDelete = async (id: number) => {
        const res = await fetch(`${baseUrl}/${id}`, {
            method: 'DELETE',
            headers: jsonHeaders(),
        });
        if (res.ok) {
            toast.success('Item deleted.');
            reload();
        } else {
            toast.error('Failed to delete item.');
        }
    };

    const startEdit = (item: HandoffItem) => {
        setEditingId(item.id);
        setForm({ category: item.category, name: item.name, value: item.value ?? '' });
        setAdding(false);
    };

    const completedCount = items.filter((i) => i.is_completed).length;
    const progressPercent = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

    const grouped = categories.map((cat) => ({
        ...cat,
        items: items.filter((i) => i.category === cat.value),
    })).filter((g) => g.items.length > 0);

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-semibold">Handoff Documentation</h2>
                    <p className="text-sm text-muted-foreground">
                        Credentials, assets, and guides for project completion
                    </p>
                </div>
                <Button onClick={() => { resetForm(); setAdding(true); }}>
                    <Plus className="size-4" />
                    <span className="hidden sm:inline">Add Item</span>
                </Button>
            </div>

            {items.length > 0 && (
                <div className="rounded-lg border bg-card p-3">
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Completion</span>
                        <span className="font-medium tabular-nums">
                            {completedCount} of {items.length} ({progressPercent}%)
                        </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted">
                        <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>
                </div>
            )}

            {(adding || editingId !== null) && (
                <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                    <h3 className="mb-3 text-sm font-medium">
                        {editingId ? 'Edit Item' : 'New Handoff Item'}
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">Category</label>
                            <select
                                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                value={form.category}
                                onChange={(e) => setForm({ ...form, category: e.target.value })}
                            >
                                {categories.map((c) => (
                                    <option key={c.value} value={c.value}>{c.label}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">Name</label>
                            <Input
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                placeholder="e.g. Admin panel login, Brand assets ZIP"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && form.name.trim()) {
                                        editingId ? handleUpdate(editingId) : handleStore();
                                    }
                                }}
                            />
                        </div>
                    </div>
                    <div className="mt-3">
                        <label className="mb-1 block text-xs font-medium text-muted-foreground">
                            Value / Details
                        </label>
                        <Textarea
                            rows={2}
                            value={form.value}
                            onChange={(e) => setForm({ ...form, value: e.target.value })}
                            placeholder="URL, credentials, file location, instructions..."
                            className="min-h-[60px] resize-none text-sm"
                        />
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                        <Button
                            size="sm"
                            onClick={() => editingId ? handleUpdate(editingId) : handleStore()}
                            disabled={!form.name.trim()}
                        >
                            {editingId ? 'Update' : 'Add'}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={resetForm}>
                            Cancel
                        </Button>
                    </div>
                </div>
            )}

            {items.length === 0 && !adding ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
                    <p className="text-sm text-muted-foreground">
                        No handoff items yet. Add credentials, assets, and guides for project completion.
                    </p>
                    <Button
                        variant="outline"
                        className="mt-3"
                        onClick={() => { resetForm(); setAdding(true); }}
                    >
                        <Plus className="size-4" />
                        Add First Item
                    </Button>
                </div>
            ) : (
                <div className="space-y-4">
                    {grouped.map((group) => {
                        const Icon = group.icon;
                        return (
                            <div key={group.value}>
                                <div className="mb-2 flex items-center gap-2">
                                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${group.color}`}>
                                        <Icon className="size-3" />
                                        {group.label}
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        {group.items.filter((i) => i.is_completed).length}/{group.items.length}
                                    </span>
                                </div>
                                <div className="space-y-1">
                                    {group.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="group flex items-start gap-3 rounded-lg border border-border bg-card px-3 py-2.5 shadow-sm transition-colors hover:bg-accent/50"
                                        >
                                            <button
                                                type="button"
                                                className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border transition-colors ${
                                                    item.is_completed
                                                        ? 'border-primary bg-primary text-primary-foreground'
                                                        : 'border-muted-foreground/30 hover:border-primary'
                                                }`}
                                                onClick={() => handleToggle(item.id)}
                                            >
                                                {item.is_completed && <Check className="size-3" />}
                                            </button>
                                            <div className="min-w-0 flex-1">
                                                <span className={`text-sm font-medium ${item.is_completed ? 'line-through text-muted-foreground' : ''}`}>
                                                    {item.name}
                                                </span>
                                                {item.value && (
                                                    <p className="mt-0.5 text-xs text-muted-foreground whitespace-pre-wrap break-all">
                                                        {item.value}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-7"
                                                    onClick={() => startEdit(item)}
                                                >
                                                    <Pencil className="size-3" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="size-7 text-destructive hover:text-destructive"
                                                    onClick={() => handleDelete(item.id)}
                                                >
                                                    <Trash className="size-3" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
