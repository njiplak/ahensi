<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('job_title')->nullable()->after('email');
            $table->string('department')->nullable()->after('job_title');
            $table->string('phone', 30)->nullable()->after('department');
            $table->decimal('hourly_cost_rate', 12, 2)->nullable()->after('phone');
            $table->decimal('billable_rate', 12, 2)->nullable()->after('hourly_cost_rate');
            $table->string('employment_type')->default('full_time')->after('billable_rate');
            $table->unsignedInteger('capacity_hours_per_week')->default(40)->after('employment_type');
            $table->string('status')->default('active')->after('capacity_hours_per_week');
            $table->date('joined_at')->nullable()->after('status');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'job_title',
                'department',
                'phone',
                'hourly_cost_rate',
                'billable_rate',
                'employment_type',
                'capacity_hours_per_week',
                'status',
                'joined_at',
            ]);
        });
    }
};
