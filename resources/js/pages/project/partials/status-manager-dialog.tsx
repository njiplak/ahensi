import { GripVertical, Pencil, Plus, Trash, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { jsonHeaders } from '@/lib/csrf';
import type { ProjectStatus, StatusGroup } from '@/types/project-status';

const groupLabels: Record<StatusGroup, string> = {
    not_started: 'Not Started',
    active: 'Active',
    done: 'Done',
};

const defaultColors = [
    '#6b7280', '#3b82f6', '#eab308', '#22c55e', '#ef4444',
    '#8b5cf6', '#ec4899', '#14b8a6', '#f97316', '#06b6d4',
];

type Props = {
    projectId: number;
    statuses: ProjectStatus[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: () => void;
};

export default function StatusManagerDialog({ projectId, statuses, open, onOpenChange, onSuccess }: Props) {
    const [adding, setAdding] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState({ name: '', color: '#3b82f6', group: 'active' as StatusGroup });

    const resetForm = () => {
        setForm({ name: '', color: '#3b82f6', group: 'active' });
        setAdding(false);
        setEditingId(null);
    };

    const handleSave = async () => {
        if (!form.name.trim()) {
            toast.error('Status name is required.');
            return;
        }

        const url = editingId
            ? `/backoffice/project/${projectId}/status/${editingId}`
            : `/backoffice/project/${projectId}/status`;
        const method = editingId ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method,
            headers: jsonHeaders(),
            body: JSON.stringify(form),
        });

        if (res.ok) {
            toast.success(editingId ? 'Status updated.' : 'Status created.');
            resetForm();
            onSuccess();
        } else {
            const body = await res.json().catch(() => ({}));
            toast.error(body.message ?? 'Failed to save status.');
        }
    };

    const handleDelete = async (id: number) => {
        const res = await fetch(`/backoffice/project/${projectId}/status/${id}`, {
            method: 'DELETE',
            headers: jsonHeaders(),
        });
        if (res.ok) {
            toast.success('Status deleted.');
            onSuccess();
        } else {
            const body = await res.json().catch(() => ({}));
            toast.error(body.message ?? 'Cannot delete status.');
        }
    };

    const startEdit = (status: ProjectStatus) => {
        setForm({ name: status.name, color: status.color, group: status.group });
        setEditingId(status.id);
        setAdding(true);
    };

    return (
        <Dialog open={open} onOpenChange={(v) => { if (!v) resetForm(); onOpenChange(v); }}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Manage Statuses</DialogTitle>
                </DialogHeader>

                <div className="space-y-2">
                    {statuses.map((s) => (
                        <div key={s.id} className="flex items-center gap-2 rounded-md border px-3 py-2">
                            <div className="size-3 rounded-full" style={{ backgroundColor: s.color }} />
                            <span className="flex-1 text-sm font-medium">{s.name}</span>
                            <span className="text-xs text-muted-foreground">{groupLabels[s.group]}</span>
                            <Button variant="ghost" size="icon" className="size-6" onClick={() => startEdit(s)}>
                                <Pencil className="size-3" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-6 text-destructive hover:text-destructive"
                                onClick={() => handleDelete(s.id)}
                            >
                                <Trash className="size-3" />
                            </Button>
                        </div>
                    ))}
                </div>

                {adding ? (
                    <div className="space-y-3 rounded-md border p-3">
                        <div className="flex flex-col gap-1">
                            <Label className="text-xs">Name</Label>
                            <Input
                                className="h-8 text-sm"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                placeholder="e.g. In QA"
                            />
                        </div>
                        <div className="flex gap-3">
                            <div className="flex flex-1 flex-col gap-1">
                                <Label className="text-xs">Group</Label>
                                <Select value={form.group} onValueChange={(v) => setForm({ ...form, group: v as StatusGroup })}>
                                    <SelectTrigger className="h-8 text-xs">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="not_started">Not Started</SelectItem>
                                        <SelectItem value="active">Active</SelectItem>
                                        <SelectItem value="done">Done</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex flex-col gap-1">
                                <Label className="text-xs">Color</Label>
                                <div className="flex flex-wrap gap-1">
                                    {defaultColors.map((c) => (
                                        <button
                                            key={c}
                                            type="button"
                                            className={`size-5 rounded-full border-2 transition-all ${form.color === c ? 'border-foreground scale-110' : 'border-transparent'}`}
                                            style={{ backgroundColor: c }}
                                            onClick={() => setForm({ ...form, color: c })}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Button size="sm" onClick={handleSave}>
                                {editingId ? 'Update' : 'Add'}
                            </Button>
                            <Button size="sm" variant="ghost" onClick={resetForm}>Cancel</Button>
                        </div>
                    </div>
                ) : (
                    <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
                        <Plus className="size-3.5" />
                        Add Status
                    </Button>
                )}
            </DialogContent>
        </Dialog>
    );
}
