<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $addCover = ! Schema::hasColumn('job_posts', 'cover_image_path');
        $addTechnologies = ! Schema::hasColumn('job_posts', 'technologies');

        Schema::table('job_posts', function (Blueprint $table) use ($addCover, $addTechnologies): void {
            if ($addCover) {
                $table->string('cover_image_path')->nullable();
            }
            if ($addTechnologies) {
                $table->json('technologies')->nullable();
            }
        });
    }

    public function down(): void
    {
        // Preserve uploaded covers and provider-entered technologies.
    }
};
