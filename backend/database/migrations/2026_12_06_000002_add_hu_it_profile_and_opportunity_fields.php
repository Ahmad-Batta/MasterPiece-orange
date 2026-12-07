<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('seeker', function (Blueprint $table): void {
            $table->foreignId('major_id')->nullable()->constrained('majors');
            $table->unsignedSmallInteger('completed_credit_hours')->default(0);
            $table->json('completed_course_codes')->nullable();
            $table->foreignId('target_career_path_id')->nullable()->constrained('career_paths');
        });

        Schema::table('companies', function (Blueprint $table): void {
            $table->enum('provider_type', ['internship_provider', 'course_provider'])->nullable();
        });

        Schema::table('job_posts', function (Blueprint $table): void {
            $table->json('target_major_codes')->nullable();
            $table->json('target_career_path_slugs')->nullable();
            $table->text('internship_details')->nullable();
            $table->unsignedSmallInteger('internship_duration_weeks')->nullable();
            $table->text('course_details')->nullable();
            $table->decimal('course_fee_amount', 10, 2)->nullable();
            $table->char('course_fee_currency', 3)->nullable();
        });
    }

    public function down(): void
    {
        // Preserve student progress and provider opportunities on rollback.
    }
};
