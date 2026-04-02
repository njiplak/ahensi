<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Client segmentation fields
        Schema::table('clients', function (Blueprint $table) {
            $table->string('revenue_tier')->nullable()->after('status');
            $table->string('engagement_level')->nullable()->after('revenue_tier');
            $table->timestamp('re_engagement_sent_at')->nullable()->after('engagement_level');
        });

        // Client communication log
        Schema::create('client_communications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('type');
            $table->string('subject');
            $table->text('description')->nullable();
            $table->string('contact_person')->nullable();
            $table->timestamp('occurred_at');
            $table->timestamps();
        });

        // Upsell/cross-sell opportunities
        Schema::create('upsell_opportunities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('service_id')->nullable()->constrained('services')->nullOnDelete();
            $table->string('title');
            $table->text('description')->nullable();
            $table->decimal('estimated_value', 15, 2)->nullable();
            $table->string('status')->default('identified');
            $table->timestamps();
        });

        // Referral tracking
        Schema::create('referrals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('referrer_client_id')->constrained('clients')->cascadeOnDelete();
            $table->foreignId('referred_client_id')->nullable()->constrained('clients')->nullOnDelete();
            $table->foreignId('referred_lead_id')->nullable()->constrained('leads')->nullOnDelete();
            $table->string('referred_name');
            $table->string('status')->default('pending');
            $table->text('reward_notes')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        // Account review templates
        Schema::create('account_review_templates', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->text('description')->nullable();
            $table->json('sections');
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        // Account reviews (per client)
        Schema::create('account_reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->foreignId('template_id')->nullable()->constrained('account_review_templates')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('period');
            $table->json('content');
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('account_reviews');
        Schema::dropIfExists('account_review_templates');
        Schema::dropIfExists('referrals');
        Schema::dropIfExists('upsell_opportunities');
        Schema::dropIfExists('client_communications');

        Schema::table('clients', function (Blueprint $table) {
            $table->dropColumn(['revenue_tier', 'engagement_level', 're_engagement_sent_at']);
        });
    }
};
