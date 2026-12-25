<?php

namespace Tests\Feature;

use App\Models\Company;
use App\Models\JobPost;
use App\Models\Seeker;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SavedOpportunitiesTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        // These tests must never run against the shared MySQL database.
        if (DB::connection()->getDriverName() !== 'sqlite' || config('database.connections.sqlite.database') !== ':memory:') {
            throw new \RuntimeException('Saved opportunities tests require in-memory SQLite.');
        }
        $this->artisan('migrate', ['--force' => true])->assertSuccessful();
    }

    public function test_saving_listing_and_removing_are_private_and_idempotent(): void
    {
        $student = $this->student();
        $other = $this->student();
        $training = $this->makePost('internship', 'internship_provider', 'Training');
        $course = $this->makePost('course', 'course_provider', 'Course');
        $url = '/api/seeker/saved-opportunities';
        $pathId = DB::table('career_paths')->insertGetId([
            'slug' => 'other-path', 'name_ar' => 'مسار آخر', 'name_en' => 'Other path',
        ]);
        $student->update(['target_career_path_id' => $pathId]);
        $training->update(['target_career_path_slugs' => ['fullstack']]);
        $course->update(['target_career_path_slugs' => ['fullstack']]);

        $this->getJson($url)->assertUnauthorized();
        Sanctum::actingAs($training->company, ['role:company']);
        $this->getJson($url)->assertForbidden();
        $this->putJson($url.'/'.$training->post_id)->assertForbidden();
        Sanctum::actingAs($student, ['role:seeker']);
        $this->putJson($url.'/'.$training->post_id)->assertOk()->assertJsonPath('data.saved', true);
        $this->putJson($url.'/'.$training->post_id)->assertOk();
        $this->putJson($url.'/'.$course->post_id)->assertOk();
        $this->assertSame(2, DB::table('saved_jobs')->count());
        $this->assertSame(0, DB::table('applications')->count());
        $this->assertSame(0, DB::table('course_payments')->count());
        $this->assertSame($pathId, $student->fresh()->target_career_path_id);
        $this->getJson($url.'?per_page=1')->assertOk()->assertJsonPath('data.saved_count', 2)
            ->assertJsonPath('data.pagination.total', 2)->assertJsonPath('data.items.0.job_post_id', $course->post_id);
        $this->getJson($url.'?provider_type=course_provider&search=Course')->assertOk()
            ->assertJsonPath('data.pagination.total', 1);
        $this->postJson($url.'/status', ['opportunity_ids' => [$training->post_id, $course->post_id]])
            ->assertOk()->assertJsonCount(2, 'data.saved_ids');
        $this->postJson($url.'/status', ['opportunity_ids' => range(1, 101)])->assertUnprocessable();

        Sanctum::actingAs($other, ['role:seeker']);
        $this->getJson($url)->assertOk()->assertJsonPath('data.saved_count', 0);
        $this->deleteJson($url.'/'.$training->post_id)->assertOk();
        $this->assertSame(2, DB::table('saved_jobs')->count());

        Sanctum::actingAs($student, ['role:seeker']);
        $training->update(['status' => 'closed']);
        $this->getJson($url)->assertOk()->assertJsonPath('data.items.1.available', false)
            ->assertJsonPath('data.items.1.opportunity', null);
        $this->putJson($url.'/'.$training->post_id)->assertNotFound();
        $this->postJson($url.'/status', ['opportunity_ids' => [$training->post_id]])
            ->assertOk()->assertJsonCount(0, 'data.saved_ids');
        $this->deleteJson($url.'/'.$training->post_id)->assertOk();
        $this->deleteJson($url.'/'.$training->post_id)->assertOk();
        $this->assertDatabaseHas('job_posts', ['post_id' => $training->post_id]);
    }

    public function test_corrective_migration_preserves_an_existing_table(): void
    {
        $migration = require database_path('migrations/2026_12_26_000001_restore_saved_jobs_if_missing.php');
        $migration->up();
        $migration->down();
        $this->assertTrue(Schema::hasTable('saved_jobs'));
    }

    public function test_bookmarking_does_not_change_academic_matching(): void
    {
        $majorId = DB::table('majors')->insertGetId(['code' => 'CS', 'name_ar' => 'علوم الحاسوب', 'name_en' => 'Computer Science']);
        $pathId = DB::table('career_paths')->insertGetId(['slug' => 'fullstack', 'name_ar' => 'تطوير', 'name_en' => 'Development']);
        $student = $this->student();
        $student->update(['major_id' => $majorId, 'target_career_path_id' => $pathId, 'completed_course_codes' => ['A']]);
        $post = $this->makePost('course', 'course_provider', 'Course');
        $post->update([
            'target_major_codes' => ['CS'], 'target_career_path_slugs' => ['fullstack'],
            'required_academic_course_codes' => ['A', 'B'],
        ]);
        Sanctum::actingAs($student, ['role:seeker']);
        $input = ['opportunity_ids' => [$post->post_id]];
        $before = $this->postJson('/api/seeker/academic-matches', $input)->assertOk()
            ->assertJsonPath('data.items.0.score', 80)->json('data.items');
        $this->putJson('/api/seeker/saved-opportunities/'.$post->post_id)->assertOk();
        $this->assertSame($before, $this->postJson('/api/seeker/academic-matches', $input)->assertOk()->json('data.items'));
        $this->deleteJson('/api/seeker/saved-opportunities/'.$post->post_id)->assertOk();
        $this->assertSame($before, $this->postJson('/api/seeker/academic-matches', $input)->assertOk()->json('data.items'));
    }

    private function student(): Seeker
    {
        return Seeker::create([
            'first name' => 'Test', 'last name' => 'Student', 'email' => uniqid().'@example.test',
            'hashed password' => '', 'password' => 'SecretPassword1!', 'headline' => '',
            'biography' => '', 'linkedIn url' => '', 'skills' => '[]', 'location' => '', 'major' => '',
        ]);
    }

    private function makePost(string $type, string $provider, string $title): JobPost
    {
        $company = Company::create([
            'company_name' => 'Test provider', 'industry' => 'IT', 'description' => '', 'location' => 'Amman',
            'email' => uniqid().'@example.test', 'verification_status' => 'verified',
            'provider_type' => $provider, 'is_active' => true,
        ]);

        return JobPost::create([
            'company_id' => $company->company_id, 'title' => $title, 'content' => 'Test content',
            'post_type' => $type, 'status' => 'active',
        ]);
    }
}
