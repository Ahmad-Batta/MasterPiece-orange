<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('companies') || Schema::hasColumn('companies', 'courses_commission_agreed_at')) {
            return;
        }

        Schema::table('companies', function (Blueprint $table): void {
            $table->timestamp('courses_commission_agreed_at')->nullable();
        });
    }

    public function down(): void
    {
        // Keep the recorded agreement history.
    }
};
