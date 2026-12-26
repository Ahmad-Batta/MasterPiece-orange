<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('course_reviews')) {
            return;
        }

        Schema::create('course_reviews', function (Blueprint $table): void {
            $table->id();
            $table->integer('seeker_id');
            $table->integer('job_post_id');
            $table->unsignedTinyInteger('rating');
            $table->string('comment', 1000)->nullable();
            $table->boolean('is_visible')->default(true);
            $table->timestamps();

            $table->foreign('seeker_id')->references('seeker_id')->on('seeker')->restrictOnDelete();
            $table->foreign('job_post_id')->references('post_id')->on('job_posts')->restrictOnDelete();
            $table->unique(['seeker_id', 'job_post_id']);
            $table->index(['job_post_id', 'is_visible', 'created_at']);
        });
    }

    public function down(): void
    {
        // Preserve reviews if application code is rolled back.
    }
};
