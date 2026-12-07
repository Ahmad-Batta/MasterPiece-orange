<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('saved_jobs');
        Schema::dropIfExists('notifications');
        Schema::dropIfExists('matching_jobs');

        $columns = [
            'cv_path', 'parsed_cv_text', 'education', 'experience', 'projects',
            'skills_grouped', 'certifications', 'languages',
        ];

        foreach ($columns as $column) {
            if (Schema::hasColumn('seeker', $column)) {
                Schema::table('seeker', function (Blueprint $table) use ($column): void {
                    $table->dropColumn($column);
                });
            }
        }
    }

    public function down(): void
    {
        // Dropped CV data cannot be recreated by rolling back a migration.
    }
};
