<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('job_posts') && ! Schema::hasColumn('job_posts', 'required_academic_course_codes')) {
            Schema::table('job_posts', function (Blueprint $table): void {
                $table->json('required_academic_course_codes')->nullable();
            });
        }
    }

    public function down(): void
    {
        // Keep saved provider requirements if this migration is rolled back.
    }
};
