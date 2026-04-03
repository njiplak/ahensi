<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('saas_startup_sections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('saas_startup_id')->constrained()->cascadeOnDelete();
            $table->string('section');
            $table->json('content')->nullable();
            $table->string('status')->default('not_started');
            $table->text('notes')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->unique(['saas_startup_id', 'section']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('saas_startup_sections');
    }
};
