import { FileText, LoaderCircle, Save } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { jsonHeaders } from '@/lib/csrf';
import type { Project } from '@/types/project';

type BriefData = {
    objectives: string;
    target_audience: string;
    brand_guidelines: string;
    reference_links: string;
    notes: string;
};

const emptyBrief: BriefData = {
    objectives: '',
    target_audience: '',
    brand_guidelines: '',
    reference_links: '',
    notes: '',
};

const fields: { key: keyof BriefData; label: string; placeholder: string; rows: number }[] = [
    {
        key: 'objectives',
        label: 'Objectives',
        placeholder: 'What are the project goals? What does success look like?',
        rows: 3,
    },
    {
        key: 'target_audience',
        label: 'Target Audience',
        placeholder: 'Who is the end user? Demographics, behaviors, pain points...',
        rows: 3,
    },
    {
        key: 'brand_guidelines',
        label: 'Brand Guidelines',
        placeholder: 'Colors, fonts, tone of voice, logo usage, style references...',
        rows: 3,
    },
    {
        key: 'reference_links',
        label: 'Reference Links',
        placeholder: 'Competitor sites, inspiration, existing assets, Drive/Figma links...',
        rows: 3,
    },
    {
        key: 'notes',
        label: 'Additional Notes',
        placeholder: 'Anything else the team should know...',
        rows: 3,
    },
];

type Props = {
    project: Project;
};

export default function BriefTab({ project }: Props) {
    const [data, setData] = useState<BriefData>(emptyBrief);
    const [loaded, setLoaded] = useState(false);
    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);
    const baseUrl = `/backoffice/project/${project.id}/brief`;

    const load = useCallback(async () => {
        const res = await fetch(`${baseUrl}/fetch`);
        if (res.ok) {
            const json = await res.json();
            if (json.data) {
                setData({
                    objectives: json.data.objectives ?? '',
                    target_audience: json.data.target_audience ?? '',
                    brand_guidelines: json.data.brand_guidelines ?? '',
                    reference_links: json.data.reference_links ?? '',
                    notes: json.data.notes ?? '',
                });
            }
        }
        setLoaded(true);
    }, [baseUrl]);

    useEffect(() => {
        load();
    }, [load]);

    const setField = (key: keyof BriefData, value: string) => {
        setData((prev) => ({ ...prev, [key]: value }));
        setDirty(true);
    };

    const handleSave = async () => {
        setSaving(true);
        const res = await fetch(baseUrl, {
            method: 'POST',
            headers: jsonHeaders(),
            body: JSON.stringify(data),
        });
        if (res.ok) {
            toast.success('Brief saved.');
            setDirty(false);
        } else {
            const body = await res.json().catch(() => ({}));
            toast.error(body.message ?? 'Failed to save brief.');
        }
        setSaving(false);
    };

    if (!loaded) {
        return (
            <div className="flex items-center justify-center py-12">
                <LoaderCircle className="size-5 animate-spin text-muted-foreground" />
            </div>
        );
    }

    const isEmpty = Object.values(data).every((v) => !v.trim());

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-semibold">Project Brief</h2>
                    <p className="text-sm text-muted-foreground">
                        Objectives, target audience, brand guidelines, and reference materials
                    </p>
                </div>
                <Button onClick={handleSave} disabled={saving || !dirty}>
                    {saving ? (
                        <LoaderCircle className="size-4 animate-spin" />
                    ) : (
                        <Save className="size-4" />
                    )}
                    <span className="hidden sm:inline">Save Brief</span>
                </Button>
            </div>

            {isEmpty && !dirty ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
                    <FileText className="mb-2 size-8 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                        No brief yet. Fill in the fields below to keep the team aligned.
                    </p>
                </div>
            ) : null}

            <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-sm">
                {fields.map((field) => (
                    <div key={field.key} className="flex flex-col gap-1.5">
                        <Label>{field.label}</Label>
                        <Textarea
                            rows={field.rows}
                            value={data[field.key]}
                            onChange={(e) => setField(field.key, e.target.value)}
                            placeholder={field.placeholder}
                            className="resize-none text-sm"
                        />
                    </div>
                ))}
            </div>

            {dirty && (
                <div className="flex justify-end">
                    <Button onClick={handleSave} disabled={saving}>
                        {saving ? (
                            <LoaderCircle className="size-4 animate-spin" />
                        ) : (
                            <Save className="size-4" />
                        )}
                        Save Brief
                    </Button>
                </div>
            )}
        </div>
    );
}
