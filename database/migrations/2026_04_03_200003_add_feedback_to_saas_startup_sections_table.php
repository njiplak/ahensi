<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('saas_startup_sections', function (Blueprint $table) {
            $table->json('feedback')->nullable()->after('notes');
            $table->timestamp('analyzed_at')->nullable()->after('feedback');
        });

        Schema::table('saas_startups', function (Blueprint $table) {
            $table->json('overall_feedback')->nullable()->after('current_section');
            $table->timestamp('analyzed_at')->nullable()->after('overall_feedback');
        });
    }

    public function down(): void
    {
        Schema::table('saas_startup_sections', function (Blueprint $table) {
            $table->dropColumn(['feedback', 'analyzed_at']);
        });

        Schema::table('saas_startups', function (Blueprint $table) {
            $table->dropColumn(['overall_feedback', 'analyzed_at']);
        });
    }
};
