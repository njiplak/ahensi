import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import type { LeadStatus, LostReason, WonReason } from '@/types/lead';
import { LOST_REASON_LABELS, WON_REASON_LABELS } from '@/types/lead';

type Props = {
    status: 'won' | 'lost';
    companyName: string;
    onConfirm: (data: { status: LeadStatus; won_reason?: WonReason; lost_reason?: LostReason; reason_note?: string }) => void;
    onCancel: () => void;
    submitting: boolean;
};

export default function WinLossDialog({ status, companyName, onConfirm, onCancel, submitting }: Props) {
    const [reason, setReason] = useState('');
    const [reasonNote, setReasonNote] = useState('');

    const isWon = status === 'won';
    const labels = isWon ? WON_REASON_LABELS : LOST_REASON_LABELS;

    const handleConfirm = () => {
        if (!reason) return;

        const data: Parameters<typeof onConfirm>[0] = { status };
        if (isWon) {
            data.won_reason = reason as WonReason;
        } else {
            data.lost_reason = reason as LostReason;
        }
        if (reasonNote.trim()) {
            data.reason_note = reasonNote.trim();
        }
        onConfirm(data);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="mx-4 w-full max-w-md rounded-xl border bg-card p-5 shadow-lg">
                <h3 className="text-lg font-semibold">
                    {isWon ? 'Deal Won' : 'Deal Lost'}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                    {isWon
                        ? `Mark "${companyName}" as won. Why did you win this deal?`
                        : `Mark "${companyName}" as lost. Why did you lose this deal?`
                    }
                </p>

                <div className="mt-4 space-y-3">
                    <div className="flex flex-col gap-1.5">
                        <Label>Reason</Label>
                        <Select value={reason} onValueChange={setReason}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select reason..." />
                            </SelectTrigger>
                            <SelectContent>
                                {(Object.entries(labels) as [string, string][]).map(([key, label]) => (
                                    <SelectItem key={key} value={key}>{label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label>Note (optional)</Label>
                        <Textarea
                            rows={2}
                            value={reasonNote}
                            onChange={(e) => setReasonNote(e.target.value)}
                            placeholder="Additional context..."
                        />
                    </div>
                </div>

                <div className="mt-5 flex gap-2">
                    <Button variant="outline" onClick={onCancel} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button
                        onClick={handleConfirm}
                        disabled={!reason || submitting}
                        variant={isWon ? 'default' : 'destructive'}
                    >
                        {submitting && <Loader2 className="size-4 animate-spin" />}
                        {isWon ? 'Mark as Won' : 'Mark as Lost'}
                    </Button>
                </div>
            </div>
        </div>
    );
}
