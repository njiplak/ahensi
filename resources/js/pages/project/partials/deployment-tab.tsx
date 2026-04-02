import { Check, Cloud, ExternalLink, Globe, Pencil, Plus, Server, Trash, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { jsonHeaders } from '@/lib/csrf';
import type { Project } from '@/types/project';

type ChecklistItem = {
    id: number;
    name: string;
    is_completed: boolean;
    sort_order: number;
};

type Deployment = {
    id: number;
    environment: string;
    url: string | null;
    status: string;
    deployed_at: string | null;
    notes: string | null;
    checklist_items: ChecklistItem[];
};

const statusConfig: Record<string, { label: string; className: string }> = {
    pending: { label: 'Pending', className: 'bg-gray-50 text-gray-600 ring-gray-500/10' },
    deployed: { label: 'Deployed', className: 'bg-blue-50 text-blue-700 ring-blue-700/10' },
    verified: { label: 'Verified', className: 'bg-green-50 text-green-700 ring-green-600/20' },
    failed: { label: 'Failed', className: 'bg-red-50 text-red-700 ring-red-600/10' },
};

const envConfig: Record<string, { label: string; icon: typeof Server }> = {
    staging: { label: 'Staging', icon: Server },
    production: { label: 'Production', icon: Globe },
};

function formatDate(date: string | null): string {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

type Props = {
    project: Project;
};

export default function DeploymentTab({ project }: Props) {
    const [deployments, setDeployments] = useState<Deployment[]>([]);
    const [adding, setAdding] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState({ environment: 'staging', url: '', status: 'pending', deployed_at: '', notes: '' });
    const [checklistInput, setChecklistInput] = useState<Record<number, string>>({});
    const baseUrl = `/backoffice/project/${project.id}/deployment`;

    const reload = useCallback(async () => {
        const res = await fetch(`${baseUrl}/fetch`);
        const json = await res.json();
        setDeployments(json.items ?? []);
    }, [baseUrl]);

    useEffect(() => {
        reload();
    }, [reload]);

    const resetForm = () => {
        setForm({ environment: 'staging', url: '', status: 'pending', deployed_at: '', notes: '' });
        setAdding(false);
        setEditingId(null);
    };

    const handleStore = async () => {
        const payload = { ...form, url: form.url || null, deployed_at: form.deployed_at || null, notes: form.notes || null };
        const res = await fetch(baseUrl, {
            method: 'POST',
            headers: jsonHeaders(),
            body: JSON.stringify(payload),
        });
        if (res.ok) {
            toast.success('Deployment created.');
            resetForm();
            reload();
        } else {
            const body = await res.json().catch(() => ({}));
            toast.error(body.message ?? 'Failed to create deployment.');
        }
    };

    const handleUpdate = async (id: number) => {
        const payload = { ...form, url: form.url || null, deployed_at: form.deployed_at || null, notes: form.notes || null };
        const res = await fetch(`${baseUrl}/${id}`, {
            method: 'PUT',
            headers: jsonHeaders(),
            body: JSON.stringify(payload),
        });
        if (res.ok) {
            toast.success('Deployment updated.');
            resetForm();
            reload();
        } else {
            const body = await res.json().catch(() => ({}));
            toast.error(body.message ?? 'Failed to update deployment.');
        }
    };

    const handleDelete = async (id: number) => {
        const res = await fetch(`${baseUrl}/${id}`, {
            method: 'DELETE',
            headers: jsonHeaders(),
        });
        if (res.ok) {
            toast.success('Deployment deleted.');
            reload();
        } else {
            toast.error('Failed to delete deployment.');
        }
    };

    const startEdit = (d: Deployment) => {
        setEditingId(d.id);
        setForm({
            environment: d.environment,
            url: d.url ?? '',
            status: d.status,
            deployed_at: d.deployed_at ? d.deployed_at.split('T')[0] : '',
            notes: d.notes ?? '',
        });
        setAdding(false);
    };

    const addChecklistItem = async (deploymentId: number) => {
        const name = checklistInput[deploymentId]?.trim();
        if (!name) return;
        const res = await fetch(`${baseUrl}/${deploymentId}/checklist`, {
            method: 'POST',
            headers: jsonHeaders(),
            body: JSON.stringify({ name }),
        });
        if (res.ok) {
            setChecklistInput({ ...checklistInput, [deploymentId]: '' });
            reload();
        } else {
            toast.error('Failed to add checklist item.');
        }
    };

    const toggleChecklistItem = async (deploymentId: number, itemId: number) => {
        const res = await fetch(`${baseUrl}/${deploymentId}/checklist/${itemId}/toggle`, {
            method: 'PATCH',
            headers: jsonHeaders(),
        });
        if (res.ok) {
            reload();
        } else {
            toast.error('Failed to toggle item.');
        }
    };

    const deleteChecklistItem = async (deploymentId: number, itemId: number) => {
        const res = await fetch(`${baseUrl}/${deploymentId}/checklist/${itemId}`, {
            method: 'DELETE',
            headers: jsonHeaders(),
        });
        if (res.ok) {
            reload();
        } else {
            toast.error('Failed to delete item.');
        }
    };

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-semibold">Deployment Tracking</h2>
                    <p className="text-sm text-muted-foreground">
                        Staging/production URLs, deployment status, and go-live checklists
                    </p>
                </div>
                <Button onClick={() => { resetForm(); setAdding(true); }}>
                    <Plus className="size-4" />
                    <span className="hidden sm:inline">Add Deployment</span>
                </Button>
            </div>

            {(adding || editingId !== null) && (
                <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                    <h3 className="mb-3 text-sm font-medium">
                        {editingId ? 'Edit Deployment' : 'New Deployment'}
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">Environment</label>
                            <select
                                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                value={form.environment}
                                onChange={(e) => setForm({ ...form, environment: e.target.value })}
                            >
                                <option value="staging">Staging</option>
                                <option value="production">Production</option>
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">Status</label>
                            <select
                                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                                value={form.status}
                                onChange={(e) => setForm({ ...form, status: e.target.value })}
                            >
                                <option value="pending">Pending</option>
                                <option value="deployed">Deployed</option>
                                <option value="verified">Verified</option>
                                <option value="failed">Failed</option>
                            </select>
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">URL</label>
                            <Input
                                type="url"
                                value={form.url}
                                onChange={(e) => setForm({ ...form, url: e.target.value })}
                                placeholder="https://staging.example.com"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-medium text-muted-foreground">Deployed At</label>
                            <Input
                                type="date"
                                value={form.deployed_at}
                                onChange={(e) => setForm({ ...form, deployed_at: e.target.value })}
                            />
                        </div>
                    </div>
                    <div className="mt-3">
                        <label className="mb-1 block text-xs font-medium text-muted-foreground">Notes</label>
                        <Textarea
                            rows={2}
                            value={form.notes}
                            onChange={(e) => setForm({ ...form, notes: e.target.value })}
                            placeholder="Deployment notes, server details, etc."
                            className="min-h-[60px] resize-none text-sm"
                        />
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                        <Button
                            size="sm"
                            onClick={() => editingId ? handleUpdate(editingId) : handleStore()}
                        >
                            {editingId ? 'Update' : 'Create'}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={resetForm}>
                            Cancel
                        </Button>
                    </div>
                </div>
            )}

            {deployments.length === 0 && !adding ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
                    <Cloud className="mb-2 size-8 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                        No deployments yet. Track staging and production environments.
                    </p>
                    <Button
                        variant="outline"
                        className="mt-3"
                        onClick={() => { resetForm(); setAdding(true); }}
                    >
                        <Plus className="size-4" />
                        Add First Deployment
                    </Button>
                </div>
            ) : (
                <div className="space-y-4">
                    {deployments.map((deployment) => {
                        const env = envConfig[deployment.environment] ?? envConfig.staging;
                        const status = statusConfig[deployment.status] ?? statusConfig.pending;
                        const EnvIcon = env.icon;
                        const checklist = deployment.checklist_items ?? [];
                        const completedChecklist = checklist.filter((i) => i.is_completed).length;

                        return (
                            <div key={deployment.id} className="rounded-xl border border-border bg-card p-5 shadow-sm">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <div className={`flex size-9 items-center justify-center rounded-lg ${
                                            deployment.environment === 'production'
                                                ? 'bg-orange-50 text-orange-600'
                                                : 'bg-blue-50 text-blue-600'
                                        }`}>
                                            <EnvIcon className="size-4.5" />
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-sm font-semibold">{env.label}</h3>
                                                <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${status.className}`}>
                                                    {status.label}
                                                </span>
                                            </div>
                                            {deployment.url && (
                                                <a
                                                    href={deployment.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="mt-0.5 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                                                >
                                                    {deployment.url}
                                                    <ExternalLink className="size-3" />
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <Button variant="ghost" size="icon" className="size-8" onClick={() => startEdit(deployment)}>
                                            <Pencil className="size-3.5" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="size-8 text-destructive hover:text-destructive"
                                            onClick={() => handleDelete(deployment.id)}
                                        >
                                            <Trash className="size-3.5" />
                                        </Button>
                                    </div>
                                </div>

                                {deployment.deployed_at && (
                                    <p className="mt-2 text-xs text-muted-foreground">
                                        Deployed: {formatDate(deployment.deployed_at)}
                                    </p>
                                )}

                                {deployment.notes && (
                                    <p className="mt-2 text-sm text-muted-foreground whitespace-pre-wrap">{deployment.notes}</p>
                                )}

                                <div className="mt-4 border-t pt-3">
                                    <div className="mb-2 flex items-center justify-between">
                                        <h4 className="text-xs font-medium text-muted-foreground">
                                            Go-Live Checklist
                                            {checklist.length > 0 && (
                                                <span className="ml-1.5 tabular-nums">
                                                    ({completedChecklist}/{checklist.length})
                                                </span>
                                            )}
                                        </h4>
                                    </div>

                                    {checklist.length > 0 && (
                                        <div className="mb-2 space-y-1">
                                            {checklist.map((item) => (
                                                <div key={item.id} className="group flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        className={`flex size-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                                            item.is_completed
                                                                ? 'border-primary bg-primary text-primary-foreground'
                                                                : 'border-muted-foreground/30 hover:border-primary'
                                                        }`}
                                                        onClick={() => toggleChecklistItem(deployment.id, item.id)}
                                                    >
                                                        {item.is_completed && <Check className="size-2.5" />}
                                                    </button>
                                                    <span className={`flex-1 text-sm ${item.is_completed ? 'line-through text-muted-foreground' : ''}`}>
                                                        {item.name}
                                                    </span>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="size-6 opacity-0 transition-opacity group-hover:opacity-100"
                                                        onClick={() => deleteChecklistItem(deployment.id, item.id)}
                                                    >
                                                        <X className="size-3 text-destructive" />
                                                    </Button>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <div className="flex items-center gap-2">
                                        <Input
                                            value={checklistInput[deployment.id] ?? ''}
                                            onChange={(e) => setChecklistInput({ ...checklistInput, [deployment.id]: e.target.value })}
                                            placeholder="Add checklist item..."
                                            className="h-8 text-sm"
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') addChecklistItem(deployment.id);
                                            }}
                                        />
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="h-8 shrink-0"
                                            onClick={() => addChecklistItem(deployment.id)}
                                            disabled={!checklistInput[deployment.id]?.trim()}
                                        >
                                            <Plus className="size-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
