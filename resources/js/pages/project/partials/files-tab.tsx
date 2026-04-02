import { Download, File, FileImage, FileText, Film, Music, Plus, Trash, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { getCsrfToken } from '@/lib/csrf';
import { jsonHeaders } from '@/lib/csrf';
import type { Project } from '@/types/project';

type ProjectFile = {
    id: number;
    name: string;
    original_name: string;
    mime_type: string | null;
    size: number;
    formatted_size: string;
    category: string;
    uploader_name: string;
    created_at: string;
};

const categoryColors: Record<string, string> = {
    design: 'bg-purple-50 text-purple-700 ring-purple-500/20',
    document: 'bg-blue-50 text-blue-700 ring-blue-500/20',
    asset: 'bg-green-50 text-green-700 ring-green-500/20',
    general: 'bg-gray-50 text-gray-600 ring-gray-500/10',
};

function fileIcon(mime: string | null) {
    if (!mime) return File;
    if (mime.startsWith('image/')) return FileImage;
    if (mime.startsWith('video/')) return Film;
    if (mime.startsWith('audio/')) return Music;
    if (mime.includes('pdf') || mime.includes('document') || mime.includes('text')) return FileText;
    return File;
}

function formatRelativeTime(dateStr: string): string {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);
    if (diffMin < 1) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDay < 30) return `${diffDay}d ago`;
    return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

type Props = { project: Project };

export default function FilesTab({ project }: Props) {
    const [files, setFiles] = useState<ProjectFile[]>([]);
    const [uploading, setUploading] = useState(false);
    const [category, setCategory] = useState('general');
    const inputRef = useRef<HTMLInputElement>(null);
    const baseUrl = `/backoffice/project/${project.id}/file`;

    const reload = useCallback(async () => {
        const res = await fetch(`${baseUrl}/fetch`);
        if (res.ok) { const json = await res.json(); setFiles(json.items ?? []); }
    }, [baseUrl]);

    useEffect(() => { reload(); }, [reload]);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const fileList = e.target.files;
        if (!fileList || fileList.length === 0) return;

        setUploading(true);
        let uploaded = 0;

        for (const file of Array.from(fileList)) {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('category', category);

            const res = await fetch(baseUrl, {
                method: 'POST',
                headers: { 'X-XSRF-TOKEN': getCsrfToken(), Accept: 'application/json' },
                body: formData,
            });

            if (res.ok) uploaded++;
            else {
                const body = await res.json().catch(() => ({}));
                toast.error(body.message ?? `Failed to upload ${file.name}`);
            }
        }

        if (uploaded > 0) toast.success(`${uploaded} file(s) uploaded.`);
        setUploading(false);
        if (inputRef.current) inputRef.current.value = '';
        reload();
    };

    const handleDelete = async (id: number) => {
        const res = await fetch(`${baseUrl}/${id}`, { method: 'DELETE', headers: jsonHeaders() });
        if (res.ok) { toast.success('File deleted.'); reload(); }
        else toast.error('Failed to delete file.');
    };

    const totalSize = files.reduce((s, f) => s + f.size, 0);
    const formattedTotal = totalSize >= 1048576 ? `${(totalSize / 1048576).toFixed(1)} MB` : `${(totalSize / 1024).toFixed(1)} KB`;

    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-semibold">Files & Assets</h2>
                    <p className="text-sm text-muted-foreground">
                        {files.length} file{files.length !== 1 ? 's' : ''}{files.length > 0 ? ` (${formattedTotal})` : ''}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <select
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                    >
                        <option value="general">General</option>
                        <option value="design">Design</option>
                        <option value="document">Document</option>
                        <option value="asset">Asset</option>
                    </select>
                    <Button onClick={() => inputRef.current?.click()} disabled={uploading}>
                        {uploading ? <Upload className="size-4 animate-pulse" /> : <Plus className="size-4" />}
                        <span className="hidden sm:inline">Upload</span>
                    </Button>
                    <input ref={inputRef} type="file" multiple className="hidden" onChange={handleUpload} />
                </div>
            </div>

            {files.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
                    <Upload className="mb-2 size-8 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">No files yet. Upload designs, docs, and assets.</p>
                    <Button variant="outline" className="mt-3" onClick={() => inputRef.current?.click()}>
                        <Plus className="size-4" /> Upload First File
                    </Button>
                </div>
            ) : (
                <div className="space-y-1">
                    {files.map((f) => {
                        const Icon = fileIcon(f.mime_type);
                        return (
                            <div key={f.id} className="group flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2.5 shadow-sm transition-colors hover:bg-accent/50">
                                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                                    <Icon className="size-4.5 text-muted-foreground" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                        <span className="truncate text-sm font-medium">{f.original_name}</span>
                                        <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium capitalize ring-1 ring-inset ${categoryColors[f.category] ?? categoryColors.general}`}>
                                            {f.category}
                                        </span>
                                    </div>
                                    <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                                        <span>{f.formatted_size}</span>
                                        <span>{f.uploader_name}</span>
                                        <span>{formatRelativeTime(f.created_at)}</span>
                                    </div>
                                </div>
                                <div className="flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                                    <a href={`${baseUrl}/${f.id}/download`} target="_blank" rel="noopener noreferrer">
                                        <Button variant="ghost" size="icon" className="size-7">
                                            <Download className="size-3.5" />
                                        </Button>
                                    </a>
                                    <Button variant="ghost" size="icon" className="size-7 text-destructive hover:text-destructive" onClick={() => handleDelete(f.id)}>
                                        <Trash className="size-3.5" />
                                    </Button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
