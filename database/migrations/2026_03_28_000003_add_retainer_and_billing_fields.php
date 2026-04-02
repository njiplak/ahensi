<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->decimal('retainer_monthly_amount', 15, 2)->nullable()->after('estimated_hours');
            $table->decimal('retainer_hours_bank', 8, 2)->nullable()->after('retainer_monthly_amount');
        });

        Schema::table('expenses', function (Blueprint $table) {
            $table->foreignId('invoice_id')->nullable()->after('is_billable')
                ->constrained('invoices')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->dropConstrainedForeignId('invoice_id');
        });

        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn(['retainer_monthly_amount', 'retainer_hours_bank']);
        });
    }
};
