<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('proposal_items', function (Blueprint $table) {
            $table->decimal('estimated_hours', 8, 2)->nullable()->after('unit_price');
            $table->decimal('cost_rate', 10, 2)->nullable()->after('estimated_hours');
        });

        Schema::table('proposal_template_items', function (Blueprint $table) {
            $table->decimal('estimated_hours', 8, 2)->nullable()->after('unit_price');
            $table->decimal('cost_rate', 10, 2)->nullable()->after('estimated_hours');
        });
    }

    public function down(): void
    {
        Schema::table('proposal_items', function (Blueprint $table) {
            $table->dropColumn(['estimated_hours', 'cost_rate']);
        });

        Schema::table('proposal_template_items', function (Blueprint $table) {
            $table->dropColumn(['estimated_hours', 'cost_rate']);
        });
    }
};
