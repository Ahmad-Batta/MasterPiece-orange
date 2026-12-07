<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('majors', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 20)->unique();
            $table->string('name_ar');
            $table->string('name_en');
        });

        Schema::create('career_paths', function (Blueprint $table): void {
            $table->id();
            $table->string('slug', 50)->unique();
            $table->string('name_ar');
            $table->string('name_en');
        });

        Schema::create('courses', function (Blueprint $table): void {
            $table->id();
            $table->string('code', 100)->unique();
            $table->string('name_ar');
            $table->string('name_en');
        });

        Schema::create('major_courses', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('major_id')->constrained('majors');
            $table->foreignId('course_id')->constrained('courses');
            $table->enum('type', ['faculty_mandatory', 'major_mandatory', 'major_elective']);
            $table->json('prerequisites')->nullable();
            $table->unsignedSmallInteger('min_credit_hours')->nullable();
            $table->json('career_paths')->nullable();
            $table->unique(['major_id', 'course_id']);
        });
    }

    public function down(): void
    {
        // Preserve study-plan records if application code is rolled back.
    }
};
