<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('companies', 'verification_document_path')) {
            Schema::table('companies', function (Blueprint $table): void {
                $table->string('verification_document_path')->nullable();
            });
        }
    }

    public function down(): void
    {
        // Preserve uploaded verification records and any pre-existing column.
    }
};
