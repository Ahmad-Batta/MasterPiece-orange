<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('course_payments')) {
            return;
        }

        Schema::create('course_payments', function (Blueprint $table): void {
            $table->id();
            $table->integer('seeker_id');
            $table->integer('job_post_id');
            $table->integer('company_id');
            $table->decimal('gross_amount', 10, 3);
            $table->decimal('platform_share', 10, 3);
            $table->decimal('company_share', 10, 3);
            $table->char('currency', 3)->default('JOD');
            $table->string('stripe_session_id')->nullable()->unique();
            $table->text('checkout_url')->nullable();
            $table->string('status', 20)->default('pending')->index();
            $table->integer('application_id')->nullable();
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
            $table->unique(['seeker_id', 'job_post_id']);
            $table->index('company_id');
        });
    }

    public function down(): void
    {
        // Preserve enrollment and financial history.
    }
};
