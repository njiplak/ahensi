<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('milestones', function (Blueprint $table) {
            $table->timestamp('approved_at')->nullable()->after('completed_at');
            $table->timestamp('revision_requested_at')->nullable()->after('approved_at');
            $table->string('approved_by')->nullable()->after('revision_requested_at');
        });
    }

    public function down(): void
    {
        Schema::table('milestones', function (Blueprint $table) {
            $table->dropColumn(['approved_at', 'revision_requested_at', 'approved_by']);
        });
    }
};
