<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('job_posts') && ! Schema::hasColumn('job_posts', 'is_featured')) {
            Schema::table('job_posts', function (Blueprint $table): void {
                $table->boolean('is_featured')->default(false)->index();
            });
        }

        if (! Schema::hasTable('featured_promotions')) {
            Schema::create('featured_promotions', function (Blueprint $table): void {
                $table->id();
                $table->integer('company_id')->index();
                $table->json('post_ids');
                $table->decimal('amount', 10, 3)->default(10);
                $table->char('currency', 3)->default('JOD');
                $table->string('stripe_session_id')->nullable()->unique();
                $table->string('status', 20)->default('pending')->index();
                $table->timestamp('paid_at')->nullable();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        // Keep promotion and payment history intact.
    }
};
