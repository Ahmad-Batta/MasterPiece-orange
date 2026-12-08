<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('seeker') || Schema::hasColumn('seeker', 'free_interview_used')) {
            return;
        }

        Schema::table('seeker', function (Blueprint $table): void {
            $table->boolean('free_interview_used')->default(false);
        });
    }

    public function down(): void
    {
        // Forward-only: keep each student's free-session history.
    }
};
