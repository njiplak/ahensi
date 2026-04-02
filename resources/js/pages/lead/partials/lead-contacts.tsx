import {
    Crown,
    Loader2,
    Mail,
    Pencil,
    Phone,
    Plus,
    Trash2,
    User,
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
import { jsonHeaders } from '@/lib/csrf';
import type { ContactRole, LeadContact } from '@/types/lead';
import { CONTACT_ROLE_LABELS } from '@/types/lead';

type Props = {
    leadId: number;
};

const roleColors: Record<ContactRole, string> = {
    decision_maker: 'bg-red-50 text-red-700 ring-red-600/10',
    technical: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    billing: 'bg-green-50 text-green-700 ring-green-600/20',
    champion: 'bg-purple-50 text-purple-700 ring-purple-700/10',
    contact: 'bg-gray-50 text-gray-600 ring-gray-500/10',
};

const emptyForm = { name: '', role: 'contact' as ContactRole, email: '', phone: '', is_primary: false };

export default function LeadContacts({ leadId }: Props) {
    const [items, setItems] = useState<LeadContact[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState(emptyForm);

    const fetchItems = useCallback(async () => {
        try {
            const res = await fetch(`/backoffice/lead/${leadId}/contact/fetch`);
            const json = await res.json();
            setItems(json.items ?? []);
        } finally {
            setLoading(false);
        }
    }, [leadId]);

    useEffect(() => {
        fetchItems();
    }, [fetchItems]);

    const resetForm = () => {
        setForm(emptyForm);
        setShowForm(false);
        setEditingId(null);
    };

    const startEdit = (contact: LeadContact) => {
        setForm({
            name: contact.name,
            role: contact.role,
            email: contact.email ?? '',
            phone: contact.phone ?? '',
            is_primary: contact.is_primary,
        });
        setEditingId(contact.id);
        setShowForm(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.name.trim()) return;
        setSubmitting(true);

        const url = editingId
            ? `/backoffice/lead/${leadId}/contact/${editingId}`
            : `/backoffice/lead/${leadId}/contact`;
        const method = editingId ? 'PUT' : 'POST';

        try {
            const res = await fetch(url, {
                method,
                headers: jsonHeaders(),
                body: JSON.stringify(form),
            });
            if (!res.ok) {
                const json = await res.json().catch(() => ({}));
                toast.error(json.message ?? 'Failed to save contact.');
                return;
            }
            toast.success(editingId ? 'Contact updated.' : 'Contact added.');
            resetForm();
            fetchItems();
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        const res = await fetch(`/backoffice/lead/${leadId}/contact/${id}`, {
            method: 'DELETE',
            headers: jsonHeaders(),
        });
        if (res.ok) {
            toast.success('Contact deleted.');
            fetchItems();
        } else {
            toast.error('Failed to delete contact.');
        }
    };

    return (
        <div className="border-t pt-4">
            <div className="mb-3 flex items-center justify-between">
                <Label className="text-sm font-semibold">Contacts ({items.length})</Label>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                        if (showForm) resetForm();
                        else setShowForm(true);
                    }}
                >
                    {showForm ? <X className="size-4" /> : <Plus className="size-4" />}
                    {showForm ? 'Cancel' : 'Add'}
                </Button>
            </div>

            {showForm && (
                <form onSubmit={handleSubmit} className="mb-4 space-y-3 rounded-lg border bg-muted/30 p-3">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1">
                            <Label className="text-xs">Name</Label>
                            <Input
                                className="h-8 text-xs"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                placeholder="Contact name"
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label className="text-xs">Role</Label>
                            <Select
                                value={form.role}
                                onValueChange={(v) => setForm({ ...form, role: v as ContactRole })}
                            >
                                <SelectTrigger className="h-8 text-xs">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {(Object.entries(CONTACT_ROLE_LABELS) as [ContactRole, string][]).map(([key, label]) => (
                                        <SelectItem key={key} value={key}>{label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1">
                            <Label className="text-xs">Email</Label>
                            <Input
                                type="email"
                                className="h-8 text-xs"
                                value={form.email}
                                onChange={(e) => setForm({ ...form, email: e.target.value })}
                            />
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label className="text-xs">Phone</Label>
                            <Input
                                className="h-8 text-xs"
                                value={form.phone}
                                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                            />
                        </div>
                    </div>
                    <label className="flex items-center gap-2 text-xs">
                        <input
                            type="checkbox"
                            checked={form.is_primary}
                            onChange={(e) => setForm({ ...form, is_primary: e.target.checked })}
                            className="rounded border-gray-300"
                        />
                        Primary contact
                    </label>
                    <Button type="submit" size="sm" disabled={submitting || !form.name.trim()}>
                        {submitting && <Loader2 className="size-4 animate-spin" />}
                        {editingId ? 'Update' : 'Add Contact'}
                    </Button>
                </form>
            )}

            {loading ? (
                <div className="flex items-center justify-center py-4">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
            ) : items.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">No additional contacts.</p>
            ) : (
                <div className="space-y-1.5">
                    {items.map((contact) => (
                        <div
                            key={contact.id}
                            className="group flex items-center gap-2.5 rounded-md border bg-card px-3 py-2"
                        >
                            <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                {contact.is_primary ? (
                                    <Crown className="size-3.5" />
                                ) : (
                                    <User className="size-3.5" />
                                )}
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                    <span className="text-sm font-medium">{contact.name}</span>
                                    <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset ${roleColors[contact.role]}`}>
                                        {CONTACT_ROLE_LABELS[contact.role]}
                                    </span>
                                    {contact.is_primary && (
                                        <span className="inline-flex items-center rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
                                            Primary
                                        </span>
                                    )}
                                </div>
                                <div className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
                                    {contact.email && (
                                        <span className="flex items-center gap-1">
                                            <Mail className="size-3" />
                                            {contact.email}
                                        </span>
                                    )}
                                    {contact.phone && (
                                        <span className="flex items-center gap-1">
                                            <Phone className="size-3" />
                                            {contact.phone}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                                <button type="button" onClick={() => startEdit(contact)}>
                                    <Pencil className="size-3.5 text-muted-foreground hover:text-foreground" />
                                </button>
                                <button type="button" onClick={() => handleDelete(contact.id)}>
                                    <Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
