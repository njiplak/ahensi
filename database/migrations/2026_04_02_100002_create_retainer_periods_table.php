<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('retainer_periods', function (Blueprint $table) {
            $table->id();
            $table->foreignId('project_id')->constrained('projects')->cascadeOnDelete();
            $table->date('period_start');
            $table->date('period_end');
            $table->decimal('hours_bank', 8, 2)->default(0);
            $table->decimal('hours_rollover', 8, 2)->default(0);
            $table->string('status')->default('active');
            $table->text('notes')->nullable();
            $table->timestamps();

            $table->unique(['project_id', 'period_start']);
        });

        Schema::table('projects', function (Blueprint $table) {
            $table->boolean('retainer_rollover_enabled')->default(false)->after('retainer_hours_bank');
            $table->decimal('retainer_max_rollover_hours', 8, 2)->nullable()->after('retainer_rollover_enabled');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('retainer_periods');

        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn(['retainer_rollover_enabled', 'retainer_max_rollover_hours']);
        });
    }
};
