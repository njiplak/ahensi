import { useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, LoaderCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { CurrencyInput } from '@/components/currency-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

export default function InquiryForm() {
    const { flash } = usePage().props as any;
    const { data, setData, post, errors, processing, wasSuccessful } = useForm({
        company_name: '',
        contact_name: '',
        email: '',
        phone: '',
        industry: '',
        estimated_value: '',
        notes: '',
        source: 'organic',
    });

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/inquiry');
    };

    if (wasSuccessful || flash?.success) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background px-4">
                <div className="mx-auto max-w-md text-center">
                    <CheckCircle2 className="mx-auto size-12 text-green-500" />
                    <h1 className="mt-4 text-2xl font-semibold">Thank you!</h1>
                    <p className="mt-2 text-muted-foreground">
                        Your inquiry has been submitted. We'll be in touch shortly.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
            <div className="mx-auto w-full max-w-lg">
                <div className="rounded-xl border bg-card p-6 shadow-sm sm:p-8">
                    <h1 className="text-2xl font-semibold">Get in Touch</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Tell us about your project and we'll get back to you.
                    </p>

                    <form onSubmit={onSubmit} className="mt-6 space-y-4">
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="flex flex-col gap-1.5">
                                <Label>Company Name *</Label>
                                <Input value={data.company_name} onChange={(e) => setData('company_name', e.target.value)} />
                                {errors.company_name && <p className="text-xs text-destructive">{errors.company_name}</p>}
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label>Your Name *</Label>
                                <Input value={data.contact_name} onChange={(e) => setData('contact_name', e.target.value)} />
                                {errors.contact_name && <p className="text-xs text-destructive">{errors.contact_name}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="flex flex-col gap-1.5">
                                <Label>Email *</Label>
                                <Input type="email" value={data.email} onChange={(e) => setData('email', e.target.value)} />
                                {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label>Phone</Label>
                                <Input value={data.phone} onChange={(e) => setData('phone', e.target.value)} />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="flex flex-col gap-1.5">
                                <Label>Industry</Label>
                                <Input value={data.industry} onChange={(e) => setData('industry', e.target.value)} placeholder="e.g. E-commerce, Healthcare" />
                            </div>
                            <div className="flex flex-col gap-1.5">
                                <Label>Estimated Budget (IDR)</Label>
                                <CurrencyInput value={data.estimated_value} onValueChange={(v) => setData('estimated_value', String(v))} placeholder="Optional" />
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <Label>Tell us about your project</Label>
                            <Textarea rows={4} value={data.notes} onChange={(e) => setData('notes', e.target.value)} placeholder="What are you looking to build? What's your timeline?" />
                        </div>

                        <Button type="submit" className="w-full" disabled={processing}>
                            {processing && <LoaderCircle className="size-4 animate-spin" />}
                            Submit Inquiry
                        </Button>
                    </form>
                </div>
            </div>
        </div>
    );
}
