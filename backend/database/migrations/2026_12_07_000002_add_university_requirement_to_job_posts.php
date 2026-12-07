<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('job_posts') || Schema::hasColumn('job_posts', 'is_university_requirement')) {
            return;
        }

        Schema::table('job_posts', function (Blueprint $table): void {
            $table->boolean('is_university_requirement')->default(false);
        });
    }

    public function down(): void
    {
        // Keep opportunity requirements and existing rows on rollback.
    }
};
