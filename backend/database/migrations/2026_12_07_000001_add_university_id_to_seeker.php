<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('seeker', 'university_id')) {
            Schema::table('seeker', function (Blueprint $table): void {
                $table->string('university_id', 7)->nullable();
            });
        }
    }

    public function down(): void
    {
        // Preserve saved student IDs on rollback.
    }
};
