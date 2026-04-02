import { LoaderCircle, Pencil, Plus, Trash } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { jsonHeaders } from '@/lib/csrf';

type TemplateItem = { name: string; description: string; priority: string; estimated_hours: string };
type Template = { id: number; name: string; description: string | null; items_count: number; created_at: string };

const emptyItem: TemplateItem = { name: '', description: '', priority: 'medium', estimated_hours: '' };

export default function TaskTemplateIndex() {
    const [templates, setTemplates] = useState<Template[]>([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [items, setItems] = useState<TemplateItem[]>([]);
    const [processing, setProcessing] = useState(false);

    const reload = useCallback(async () => {
        const res = await fetch('/backoffice/task-template/fetch');
        if (res.ok) { const json = await res.json(); setTemplates(json.items ?? []); }
        setLoading(false);
    }, []);

    useEffect(() => { reload(); }, [reload]);

    const openCreate = () => {
        setEditingId(null); setName(''); setDescription(''); setItems([{ ...emptyItem }]);
        setDialogOpen(true);
    };

    const openEdit = async (id: number) => {
        const res = await fetch(`/backoffice/task-template/${id}`);
        if (!res.ok) return;
        const { data } = await res.json();
        setEditingId(data.id);
        setName(data.name);
        setDescription(data.description ?? '');
        setItems((data.items ?? []).map((i: any) => ({
            name: i.name, description: i.description ?? '', priority: i.priority, estimated_hours: i.estimated_hours?.toString() ?? '',
        })));
        setDialogOpen(true);
    };

    const handleSubmit = async () => {
        setProcessing(true);
        const url = editingId ? `/backoffice/task-template/${editingId}` : '/backoffice/task-template';
        const method = editingId ? 'PUT' : 'POST';
        const payload = {
            name, description: description || null,
            items: items.filter((i) => i.name.trim()).map((i) => ({
                ...i, estimated_hours: i.estimated_hours ? Number(i.estimated_hours) : null, description: i.description || null,
            })),
        };
        const res = await fetch(url, { method, headers: jsonHeaders(), body: JSON.stringify(payload) });
        if (res.ok) { toast.success(editingId ? 'Updated.' : 'Created.'); setDialogOpen(false); reload(); }
        else { const body = await res.json().catch(() => ({})); toast.error(body.message ?? 'Failed.'); }
        setProcessing(false);
    };

    const handleDelete = async (id: number) => {
        const res = await fetch(`/backoffice/task-template/${id}`, { method: 'DELETE', headers: jsonHeaders() });
        if (res.ok) { toast.success('Deleted.'); reload(); } else toast.error('Failed to delete.');
    };

    const updateItem = (idx: number, field: keyof TemplateItem, value: string) => {
        const copy = [...items]; copy[idx] = { ...copy[idx], [field]: value }; setItems(copy);
    };

    return (
        <>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{editingId ? 'Edit Task Template' : 'New Task Template'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="flex flex-col gap-1.5">
                            <Label>Name</Label>
                            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Homepage Design" />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <Label>Description</Label>
                            <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="resize-none text-sm" />
                        </div>
                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <Label>Tasks</Label>
                                <Button type="button" size="sm" variant="outline" onClick={() => setItems([...items, { ...emptyItem }])}>
                                    <Plus className="size-3.5" /> Add Task
                                </Button>
                            </div>
                            <div className="space-y-2">
                                {items.map((item, idx) => (
                                    <div key={idx} className="grid grid-cols-[1fr_auto_auto_auto] items-start gap-2 rounded-lg border bg-muted/30 p-2">
                                        <Input value={item.name} onChange={(e) => updateItem(idx, 'name', e.target.value)} placeholder="Task name" />
                                        <select className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={item.priority} onChange={(e) => updateItem(idx, 'priority', e.target.value)}>
                                            <option value="low">Low</option>
                                            <option value="medium">Medium</option>
                                            <option value="high">High</option>
                                            <option value="urgent">Urgent</option>
                                        </select>
                                        <Input type="number" className="w-20" placeholder="Hrs" value={item.estimated_hours} onChange={(e) => updateItem(idx, 'estimated_hours', e.target.value)} />
                                        <Button type="button" variant="ghost" size="icon" className="size-9 text-destructive" onClick={() => setItems(items.filter((_, i) => i !== idx))}>
                                            <Trash className="size-3.5" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleSubmit} disabled={processing || !name.trim()}>
                            {processing && <LoaderCircle className="size-4 animate-spin" />}
                            {editingId ? 'Update' : 'Create'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-semibold">Task Templates</h1>
                        <p className="text-sm text-muted-foreground">Reusable task sets to speed up milestone setup</p>
                    </div>
                    <Button onClick={openCreate}><Plus className="size-4" /> New Template</Button>
                </div>

                {loading ? (
                    <div className="flex justify-center py-12"><LoaderCircle className="size-5 animate-spin text-muted-foreground" /></div>
                ) : templates.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
                        <p className="text-sm text-muted-foreground">No task templates yet.</p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {templates.map((t) => (
                            <div key={t.id} className="group flex items-center gap-3 rounded-lg border border-border bg-card p-4 shadow-sm transition-colors hover:bg-accent/50">
                                <div className="min-w-0 flex-1">
                                    <span className="text-sm font-medium">{t.name}</span>
                                    {t.description && <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">{t.description}</p>}
                                    <span className="mt-0.5 block text-xs text-muted-foreground">{t.items_count} task{t.items_count !== 1 ? 's' : ''}</span>
                                </div>
                                <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                                    <Button variant="ghost" size="icon" className="size-8" onClick={() => openEdit(t.id)}><Pencil className="size-3.5" /></Button>
                                    <Button variant="ghost" size="icon" className="size-8 text-destructive hover:text-destructive" onClick={() => handleDelete(t.id)}><Trash className="size-3.5" /></Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </>
    );
}

TaskTemplateIndex.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
