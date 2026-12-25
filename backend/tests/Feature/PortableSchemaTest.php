<?php

namespace Tests\Feature;

use App\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class PortableSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_fresh_sqlite_migrations_build_all_core_tables_and_foreign_keys(): void
    {
        foreach (['categories', 'admin', 'companies', 'seeker', 'jobs', 'job_posts', 'applications', 'personal_access_tokens', 'majors', 'career_paths', 'courses', 'major_courses'] as $table) {
            $this->assertTrue(Schema::hasTable($table), "Expected {$table} to exist after the migration chain.");
        }
        $this->assertTrue(Schema::hasTable('saved_jobs'));
        foreach (['matching_jobs', 'notifications'] as $table) {
            $this->assertFalse(Schema::hasTable($table), "Expected {$table} to be removed.");
        }

        $this->assertForeignKey('seeker', 'category_id', 'categories');
        $this->assertForeignKey('jobs', 'company_id', 'companies');
        $this->assertForeignKey('jobs', 'category_id', 'categories');
        $this->assertForeignKey('job_posts', 'company_id', 'companies');
        $this->assertForeignKey('job_posts', 'job_id', 'jobs');
        $this->assertForeignKey('job_posts', 'category_id', 'categories');
        $this->assertForeignKey('applications', 'seeker_id', 'seeker');
        $this->assertForeignKey('applications', 'job_id', 'jobs');
        $this->assertForeignKey('applications', 'job_post_id', 'job_posts');
        $this->assertForeignKey('seeker', 'major_id', 'majors');
        $this->assertForeignKey('seeker', 'target_career_path_id', 'career_paths');
        $this->assertForeignKey('major_courses', 'major_id', 'majors');
        $this->assertForeignKey('major_courses', 'course_id', 'courses');
        $this->assertTrue(Schema::hasColumns('applications', ['interview_date', 'interview_link', 'company_notes']));
        $this->assertTrue(Schema::hasColumns('seeker', ['completed_credit_hours', 'completed_course_codes']));
        $this->assertTrue(Schema::hasColumns('job_posts', ['course_fee_amount', 'course_fee_currency', 'internship_details']));
        $this->assertTrue(Schema::hasColumn('companies', 'provider_type'));
        foreach (['cv_path', 'parsed_cv_text', 'education', 'experience', 'projects', 'skills_grouped', 'certifications', 'languages'] as $column) {
            $this->assertFalse(Schema::hasColumn('seeker', $column));
        }

        $this->seed();
        $this->assertDatabaseHas('admin', ['email' => 'admin@careerhub.com']);
        $this->assertSame(6, Category::query()->count());
        $this->assertDatabaseHas('job_posts', ['status' => 'active']);
        $this->assertSame('sqlite', config('database.default'));
        $this->assertSame(':memory:', config('database.connections.sqlite.database'));
    }

    private function assertForeignKey(string $table, string $column, string $referencedTable): void
    {
        $foreignKeys = collect(Schema::getForeignKeys($table));
        $this->assertTrue($foreignKeys->contains(fn (array $key): bool => $key['columns'] === [$column] && $key['foreign_table'] === $referencedTable), "Expected {$table}.{$column} to reference {$referencedTable}.");
    }
}
