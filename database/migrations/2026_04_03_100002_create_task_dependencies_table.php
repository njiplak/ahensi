<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('task_dependencies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('task_id')->constrained()->cascadeOnDelete();
            $table->foreignId('dependency_id')->constrained('tasks')->cascadeOnDelete();
            $table->string('type')->default('blocking'); // blocking, waiting_on
            $table->timestamps();

            $table->unique(['task_id', 'dependency_id']);
            $table->index('dependency_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('task_dependencies');
    }
};
