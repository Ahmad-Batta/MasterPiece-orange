<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('plans')) {
            return;
        }

        DB::table('plans')
            ->where('slug', 'student-interview-30-day')
            ->where('price', '5.00')
            ->where('currency', 'USD')
            ->update(['currency' => 'JOD']);
    }

    public function down(): void
    {
        // Keep the current price and all payment history intact.
    }
};
