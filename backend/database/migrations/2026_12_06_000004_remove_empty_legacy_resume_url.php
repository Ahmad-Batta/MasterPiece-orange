<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('seeker') || ! Schema::hasColumn('seeker', 'resume url')) {
            return;
        }

        $hasSavedUrl = DB::table('seeker')->whereNotNull('resume url')
            ->where('resume url', '!=', '')->exists();

        Schema::table('seeker', function (Blueprint $table) use ($hasSavedUrl): void {
            if ($hasSavedUrl) {
                $table->string('resume url', 100)->nullable()->change();
            } else {
                $table->dropColumn('resume url');
            }
        });
    }

    public function down(): void
    {
        // An old resume URL is never recreated or overwritten on rollback.
    }
};
