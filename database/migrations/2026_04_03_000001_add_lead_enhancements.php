<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Win/loss reasons + currency on leads
        Schema::table('leads', function (Blueprint $table) {
            $table->string('won_reason')->nullable()->after('status');
            $table->string('lost_reason')->nullable()->after('won_reason');
            $table->text('reason_note')->nullable()->after('lost_reason');
            $table->string('currency', 3)->default('IDR')->after('estimated_value');
        });

        // Lead contacts (multiple contacts per lead with roles)
        Schema::create('lead_contacts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lead_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->string('role')->default('contact'); // decision_maker, technical, billing, champion, contact
            $table->string('email')->nullable();
            $table->string('phone', 30)->nullable();
            $table->boolean('is_primary')->default(false);
            $table->timestamps();
        });

        // Lead follow-ups (tasks tied to leads)
        Schema::create('lead_follow_ups', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lead_id')->constrained()->cascadeOnDelete();
            $table->foreignId('assigned_to')->constrained('users')->cascadeOnDelete();
            $table->string('type'); // call, email, meeting, send_proposal, other
            $table->string('note')->nullable();
            $table->date('due_date');
            $table->timestamp('completed_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        // Currency on proposals
        Schema::table('proposals', function (Blueprint $table) {
            $table->string('currency', 3)->default('IDR')->after('tax_rate');
        });
    }

    public function down(): void
    {
        Schema::table('proposals', function (Blueprint $table) {
            $table->dropColumn('currency');
        });

        Schema::dropIfExists('lead_follow_ups');
        Schema::dropIfExists('lead_contacts');

        Schema::table('leads', function (Blueprint $table) {
            $table->dropColumn(['won_reason', 'lost_reason', 'reason_note', 'currency']);
        });
    }
};
