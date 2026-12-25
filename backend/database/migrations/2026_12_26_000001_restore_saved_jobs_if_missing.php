<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('saved_jobs')) {
            $this->checkExistingTable();

            return;
        }

        $seekerUnsigned = $this->isUnsigned('seeker', 'seeker_id');
        $postUnsigned = $this->isUnsigned('job_posts', 'post_id');

        Schema::create('saved_jobs', function (Blueprint $table) use ($seekerUnsigned, $postUnsigned): void {
            $table->id();
            $seeker = $table->integer('seeker_id');
            $post = $table->integer('job_post_id');
            if ($seekerUnsigned) {
                $seeker->unsigned();
            }
            if ($postUnsigned) {
                $post->unsigned();
            }
            $table->timestamps();
            $table->unique(['seeker_id', 'job_post_id']);
            $table->foreign('seeker_id')->references('seeker_id')->on('seeker')->cascadeOnDelete();
            $table->foreign('job_post_id')->references('post_id')->on('job_posts')->cascadeOnDelete();
        });
    }

    private function isUnsigned(string $table, string $column): bool
    {
        if (DB::connection()->getDriverName() !== 'mysql') {
            return false;
        }

        return str_contains(strtolower(Schema::getColumnType($table, $column, true)), 'unsigned');
    }

    private function columnType(string $table, string $column): string
    {
        $type = strtolower(Schema::getColumnType($table, $column, true));

        return preg_replace('/\(\d+\)/', '', $type);
    }

    private function checkExistingTable(): void
    {
        if (! Schema::hasColumns('saved_jobs', ['id', 'seeker_id', 'job_post_id', 'created_at', 'updated_at'])) {
            throw new RuntimeException('Existing saved_jobs table is missing required columns.');
        }

        $unique = collect(Schema::getIndexes('saved_jobs'))->contains(function (array $index): bool {
            return $index['unique'] && $index['columns'] === ['seeker_id', 'job_post_id'];
        });
        $keys = collect(Schema::getForeignKeys('saved_jobs'));
        $seekerKey = $keys->contains(fn (array $key): bool => $key['columns'] === ['seeker_id'] && $key['foreign_table'] === 'seeker' && $key['foreign_columns'] === ['seeker_id']);
        $postKey = $keys->contains(fn (array $key): bool => $key['columns'] === ['job_post_id'] && $key['foreign_table'] === 'job_posts' && $key['foreign_columns'] === ['post_id']);

        if (! $unique || ! $seekerKey || ! $postKey
            || $this->columnType('saved_jobs', 'seeker_id') !== $this->columnType('seeker', 'seeker_id')
            || $this->columnType('saved_jobs', 'job_post_id') !== $this->columnType('job_posts', 'post_id')) {
            throw new RuntimeException('Existing saved_jobs table has an incompatible schema. Review it before proceeding.');
        }
    }

    public function down(): void
    {
        // Never drop a table that may have existed before this migration.
    }
};
