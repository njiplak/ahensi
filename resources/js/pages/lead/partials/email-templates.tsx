import {
    Check,
    ChevronDown,
    Copy,
    Loader2,
    Mail,
    Pencil,
    Plus,
    Trash2,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { jsonHeaders } from '@/lib/csrf';

type EmailTemplate = {
    id: number;
    name: string;
    category: string;
    subject: string;
    body: string;
};

type Props = {
    leadId: number;
};

const categoryLabels: Record<string, string> = {
    intro: 'Introduction',
    follow_up: 'Follow Up',
    proposal: 'Proposal',
    closing: 'Closing',
    re_engagement: 'Re-engagement',
    general: 'General',
};

const categories = ['intro', 'follow_up', 'proposal', 'closing', 're_engagement', 'general'];

const emptyForm = { name: '', category: 'general', subject: '', body: '' };

export default function EmailTemplates({ leadId }: Props) {
    const [templates, setTemplates] = useState<EmailTemplate[]>([]);
    const [loading, setLoading] = useState(true);
    const [expanded, setExpanded] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [submitting, setSubmitting] = useState(false);
    const [preview, setPreview] = useState<{ subject: string; body: string } | null>(null);
    const [previewing, setPreviewing] = useState(false);

    const fetchTemplates = useCallback(async () => {
        try {
            const res = await fetch('/backoffice/email-template/fetch');
            const json = await res.json();
            setTemplates(json.items ?? []);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

    const resetForm = () => {
        setForm(emptyForm);
        setShowForm(false);
        setEditingId(null);
    };

    const startEdit = (t: EmailTemplate) => {
        setForm({ name: t.name, category: t.category, subject: t.subject, body: t.body });
        setEditingId(t.id);
        setShowForm(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.name.trim() || !form.subject.trim() || !form.body.trim()) return;
        setSubmitting(true);
        const url = editingId ? `/backoffice/email-template/${editingId}` : '/backoffice/email-template';
        const method = editingId ? 'PUT' : 'POST';
        try {
            const res = await fetch(url, { method, headers: jsonHeaders(), body: JSON.stringify(form) });
            if (!res.ok) { toast.error('Failed to save template.'); return; }
            toast.success(editingId ? 'Template updated.' : 'Template created.');
            resetForm();
            fetchTemplates();
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        const res = await fetch(`/backoffice/email-template/${id}`, { method: 'DELETE', headers: jsonHeaders() });
        if (res.ok) { toast.success('Template deleted.'); fetchTemplates(); }
    };

    const handlePreview = async (templateId: number) => {
        setPreviewing(true);
        setPreview(null);
        try {
            const res = await fetch(`/backoffice/email-template/preview/${templateId}`, {
                method: 'POST',
                headers: jsonHeaders(),
                body: JSON.stringify({ lead_id: leadId }),
            });
            if (res.ok) {
                const json = await res.json();
                setPreview(json.data);
            }
        } finally {
            setPreviewing(false);
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast.success('Copied to clipboard');
    };

    return (
        <div className="border-t pt-4">
            <button
                type="button"
                className="mb-3 flex w-full items-center justify-between"
                onClick={() => setExpanded(!expanded)}
            >
                <div className="flex items-center gap-2">
                    <Mail className="size-4" />
                    <Label className="cursor-pointer text-sm font-semibold">Email Templates</Label>
                    <span className="text-xs text-muted-foreground">({templates.length})</span>
                </div>
                <ChevronDown className={`size-4 text-muted-foreground transition-transform ${expanded ? 'rotate-180' : ''}`} />
            </button>

            {!expanded ? null : loading ? (
                <div className="flex items-center justify-center py-4"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
            ) : (
                <div className="space-y-3">
                    {/* Template list */}
                    {templates.length > 0 && (
                        <div className="space-y-1.5">
                            {templates.map((t) => (
                                <div key={t.id} className="group rounded-md border bg-card px-3 py-2">
                                    <div className="flex items-center gap-2">
                                        <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset ${
                                            t.category === 'intro' ? 'bg-blue-50 text-blue-700 ring-blue-700/10' :
                                            t.category === 'follow_up' ? 'bg-orange-50 text-orange-700 ring-orange-600/20' :
                                            t.category === 'proposal' ? 'bg-purple-50 text-purple-700 ring-purple-700/10' :
                                            t.category === 'closing' ? 'bg-green-50 text-green-700 ring-green-600/20' :
                                            t.category === 're_engagement' ? 'bg-yellow-50 text-yellow-700 ring-yellow-600/20' :
                                            'bg-gray-50 text-gray-600 ring-gray-500/10'
                                        }`}>
                                            {categoryLabels[t.category]}
                                        </span>
                                        <span className="flex-1 text-sm font-medium">{t.name}</span>
                                        <div className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                                            <button type="button" onClick={() => handlePreview(t.id)} title="Preview with lead data">
                                                <Mail className="size-3.5 text-muted-foreground hover:text-primary" />
                                            </button>
                                            <button type="button" onClick={() => startEdit(t)}>
                                                <Pencil className="size-3.5 text-muted-foreground hover:text-foreground" />
                                            </button>
                                            <button type="button" onClick={() => handleDelete(t.id)}>
                                                <Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
                                            </button>
                                        </div>
                                    </div>
                                    <p className="mt-0.5 text-xs text-muted-foreground">Subject: {t.subject}</p>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Preview */}
                    {previewing && <div className="flex items-center justify-center py-4"><Loader2 className="size-4 animate-spin text-muted-foreground" /></div>}
                    {preview && (
                        <div className="rounded-lg border bg-muted/30 p-3">
                            <div className="mb-2 flex items-center justify-between">
                                <span className="text-xs font-medium">Preview (merged)</span>
                                <button type="button" onClick={() => setPreview(null)}><X className="size-3.5 text-muted-foreground" /></button>
                            </div>
                            <div className="mb-2">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-muted-foreground">Subject:</span>
                                    <span className="flex-1 text-sm font-medium">{preview.subject}</span>
                                    <button type="button" onClick={() => copyToClipboard(preview.subject)} title="Copy subject">
                                        <Copy className="size-3.5 text-muted-foreground hover:text-foreground" />
                                    </button>
                                </div>
                            </div>
                            <div className="rounded border bg-card p-2 text-sm whitespace-pre-wrap">{preview.body}</div>
                            <Button
                                size="sm"
                                variant="outline"
                                className="mt-2"
                                onClick={() => copyToClipboard(`Subject: ${preview.subject}\n\n${preview.body}`)}
                            >
                                <Copy className="size-3" />
                                Copy All
                            </Button>
                        </div>
                    )}

                    {/* Add/Edit form */}
                    <Button type="button" variant="outline" size="sm" onClick={() => { if (showForm) resetForm(); else setShowForm(true); }}>
                        {showForm ? <X className="size-4" /> : <Plus className="size-4" />}
                        {showForm ? 'Cancel' : 'New Template'}
                    </Button>

                    {showForm && (
                        <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border bg-muted/30 p-3">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="flex flex-col gap-1">
                                    <Label className="text-xs">Name</Label>
                                    <Input className="h-8 text-xs" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Initial Outreach" />
                                </div>
                                <div className="flex flex-col gap-1">
                                    <Label className="text-xs">Category</Label>
                                    <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                                        <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            {categories.map((c) => <SelectItem key={c} value={c}>{categoryLabels[c]}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="flex flex-col gap-1">
                                <Label className="text-xs">Subject</Label>
                                <Input className="h-8 text-xs" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Re: {company} — Website Project" />
                            </div>
                            <div className="flex flex-col gap-1">
                                <Label className="text-xs">Body</Label>
                                <Textarea rows={4} className="text-xs" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Hi {contact},&#10;&#10;..." />
                                <p className="text-[10px] text-muted-foreground">
                                    Merge fields: {'{company}'} {'{contact}'} {'{value}'} {'{currency}'} {'{source}'} {'{industry}'}
                                </p>
                            </div>
                            <Button type="submit" size="sm" disabled={submitting || !form.name.trim()}>
                                {submitting && <Loader2 className="size-4 animate-spin" />}
                                {editingId ? 'Update' : 'Create'}
                            </Button>
                        </form>
                    )}
                </div>
            )}
        </div>
    );
}
