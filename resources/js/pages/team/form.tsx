import { router, useForm } from '@inertiajs/react';
import { LoaderCircle } from 'lucide-react';

import InputError from '@/components/input-error';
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
import AppLayout from '@/layouts/app-layout';
import { FormResponse } from '@/lib/constant';
import { index, show, store, update } from '@/routes/backoffice/team';
import type { TeamMember } from '@/types/team';

type RoleOption = {
    id: number;
    name: string;
};

type Props = {
    member?: TeamMember;
    roles?: RoleOption[];
};

export default function TeamForm({ member, roles = [] }: Props) {
    const { data, setData, post, put, errors, processing } = useForm(
        member
            ? {
                  name: member.name,
                  email: member.email,
                  password: '',
                  password_confirmation: '',
                  job_title: member.job_title ?? '',
                  department: member.department ?? '',
                  phone: member.phone ?? '',
                  hourly_cost_rate: member.hourly_cost_rate ?? '',
                  billable_rate: member.billable_rate ?? '',
                  employment_type: member.employment_type,
                  capacity_hours_per_week: member.capacity_hours_per_week,
                  status: member.status,
                  joined_at: member.joined_at ?? '',
                  role: member.roles?.[0]?.name ?? '',
              }
            : {
                  name: '',
                  email: '',
                  password: '',
                  password_confirmation: '',
                  job_title: '',
                  department: '',
                  phone: '',
                  hourly_cost_rate: '',
                  billable_rate: '',
                  employment_type: 'full_time',
                  capacity_hours_per_week: 40,
                  status: 'active',
                  joined_at: '',
                  role: '',
              },
    );

    const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (member) {
            put(update(member.id).url, FormResponse);
        } else {
            post(store().url, FormResponse);
        }
    };

    return (
        <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-sm">
            <h1 className="text-xl font-semibold">
                {member ? 'Edit Team Member' : 'New Team Member'}
            </h1>
            <form onSubmit={onSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Name</Label>
                        <Input
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                        />
                        <InputError message={errors?.name} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Email</Label>
                        <Input
                            type="email"
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                        />
                        <InputError message={errors?.email} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>
                            Password
                            {member && (
                                <span className="ml-1 text-xs font-normal text-muted-foreground">
                                    (leave blank to keep current)
                                </span>
                            )}
                        </Label>
                        <Input
                            type="password"
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                        />
                        <InputError message={errors?.password} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Confirm Password</Label>
                        <Input
                            type="password"
                            value={data.password_confirmation}
                            onChange={(e) =>
                                setData('password_confirmation', e.target.value)
                            }
                        />
                        <InputError message={errors?.password_confirmation} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Role</Label>
                        <Select
                            value={data.role}
                            onValueChange={(value) => setData('role', value)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select role" />
                            </SelectTrigger>
                            <SelectContent>
                                {roles.map((role) => (
                                    <SelectItem key={role.id} value={role.name}>
                                        {role.name.replace(/_/g, ' ')}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.role} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Status</Label>
                        <Select
                            value={data.status}
                            onValueChange={(value) => setData('status', value)}
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="inactive">Inactive</SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.status} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Job Title</Label>
                        <Input
                            value={data.job_title}
                            onChange={(e) => setData('job_title', e.target.value)}
                            placeholder="e.g. Senior Designer"
                        />
                        <InputError message={errors?.job_title} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Department</Label>
                        <Input
                            value={data.department}
                            onChange={(e) => setData('department', e.target.value)}
                            placeholder="e.g. Design, Engineering"
                        />
                        <InputError message={errors?.department} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Phone</Label>
                        <Input
                            value={data.phone}
                            onChange={(e) => setData('phone', e.target.value)}
                        />
                        <InputError message={errors?.phone} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Employment Type</Label>
                        <Select
                            value={data.employment_type}
                            onValueChange={(value) =>
                                setData('employment_type', value)
                            }
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="full_time">Full Time</SelectItem>
                                <SelectItem value="part_time">Part Time</SelectItem>
                                <SelectItem value="contract">Contract</SelectItem>
                                <SelectItem value="freelance">Freelance</SelectItem>
                            </SelectContent>
                        </Select>
                        <InputError message={errors?.employment_type} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Hourly Cost Rate (IDR)</Label>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={data.hourly_cost_rate}
                            onChange={(e) =>
                                setData('hourly_cost_rate', e.target.value)
                            }
                            placeholder="Internal cost per hour"
                        />
                        <InputError message={errors?.hourly_cost_rate} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Billable Rate (IDR)</Label>
                        <Input
                            type="number"
                            step="0.01"
                            min="0"
                            value={data.billable_rate}
                            onChange={(e) =>
                                setData('billable_rate', e.target.value)
                            }
                            placeholder="Client-facing rate per hour"
                        />
                        <InputError message={errors?.billable_rate} />
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                        <Label>Capacity (hours/week)</Label>
                        <Input
                            type="number"
                            min="0"
                            max="168"
                            value={data.capacity_hours_per_week}
                            onChange={(e) =>
                                setData(
                                    'capacity_hours_per_week',
                                    parseInt(e.target.value) || 0,
                                )
                            }
                        />
                        <InputError message={errors?.capacity_hours_per_week} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <Label>Joined At</Label>
                        <Input
                            type="date"
                            value={data.joined_at}
                            onChange={(e) => setData('joined_at', e.target.value)}
                        />
                        <InputError message={errors?.joined_at} />
                    </div>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                            router.visit(
                                member ? show(member.id).url : index().url,
                            )
                        }
                    >
                        Cancel
                    </Button>
                    <Button type="submit" disabled={processing}>
                        {processing && (
                            <LoaderCircle className="size-4 animate-spin" />
                        )}
                        Save
                    </Button>
                </div>
            </form>
        </div>
    );
}

TeamForm.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
