<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('course_reviews', 'share_profile')) {
            Schema::table('course_reviews', function (Blueprint $table): void {
                $table->boolean('share_profile')->default(false);
            });
        }
    }

    public function down(): void
    {
        // Retain each student's consent when application code is rolled back.
    }
};
