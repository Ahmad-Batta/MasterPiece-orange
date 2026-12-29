<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Company;
use App\Models\JobPost;
use App\Models\Seeker;
use App\Notifications\CareerNotification;
use App\Services\AdminService;
use App\Services\JobService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class NotificationsCenterTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        if (DB::getDriverName() !== 'sqlite' || config('database.connections.sqlite.database') !== ':memory:') {
            throw new \RuntimeException('Notification tests require isolated in-memory SQLite.');
        }
    }

    public function test_the_table_is_restored_and_each_role_only_sees_its_own_notifications(): void
    {
        $this->assertTrue(Schema::hasTable('notifications'));
        $student = $this->student();
        $otherStudent = $this->student();
        $provider = $this->provider();
        $admin = $this->admin();
        $this->assertSame($student->getKey(), $provider->getKey());
        $this->assertSame($student->getKey(), $admin->getKey());

        $student->notify(new CareerNotification('application_status', ['application_id' => 1, 'status' => 'Shortlisted']));
        $student->notify(new CareerNotification('interview_updated', ['application_id' => 1]));
        $provider->notify(new CareerNotification('training_application', ['application_id' => 1]));
        $admin->notify(new CareerNotification('verification_requested', ['company_id' => 1]));
        $studentId = $student->notifications()->first()->id;
        $providerId = $provider->notifications()->first()->id;

        $this->getJson('/api/notifications')->assertUnauthorized();
        Sanctum::actingAs($student, ['role:seeker']);
        $this->getJson('/api/notifications?per_page=1')->assertOk()
            ->assertJsonPath('data.pagination.total', 2)
            ->assertJsonPath('data.pagination.last_page', 2);
        $this->getJson('/api/notifications?filter=unread')->assertOk()
            ->assertJsonPath('data.unread_count', 2)
            ->assertJsonPath('data.items.0.target_available', false);
        $this->getJson('/api/notifications/unread-count')->assertOk()
            ->assertJsonPath('data.unread_count', 2);
        $this->patchJson('/api/notifications/'.$providerId.'/read')->assertNotFound();
        $this->patchJson('/api/notifications/'.$studentId.'/read')->assertOk();
        $this->patchJson('/api/notifications/'.$studentId.'/read')->assertOk();
        $this->getJson('/api/notifications?filter=unread')->assertJsonPath('data.pagination.total', 1);
        $this->patchJson('/api/notifications/read-all')->assertOk()->assertJsonPath('data.unread_count', 0);
        $this->patchJson('/api/notifications/read-all')->assertOk();

        Sanctum::actingAs($otherStudent, ['role:seeker']);
        $this->getJson('/api/notifications')->assertJsonPath('data.pagination.total', 0);
        $this->patchJson('/api/notifications/'.$studentId.'/read')->assertNotFound();
        Sanctum::actingAs($provider, ['role:company']);
        $this->getJson('/api/notifications')->assertJsonPath('data.pagination.total', 1);
        Sanctum::actingAs($admin, ['role:admin']);
        $this->getJson('/api/notifications')->assertJsonPath('data.pagination.total', 1);
        Sanctum::actingAs($student, ['role:seeker']);
        $this->getJson('/api/notifications')->assertJsonPath('data.pagination.total', 2);
    }

    public function test_hidden_opportunities_cannot_create_applications_jobs_or_notifications(): void
    {
        $provider = $this->provider();
        $training = $this->makePost($provider, 'internship', 'Training');
        $course = $this->makePost($provider, 'course', 'Free course');
        Sanctum::actingAs($this->student(), ['role:seeker']);

        $provider->update(['verification_status' => 'unverified']);
        $this->postJson('/api/jobs/'.$training->post_id.'/apply')->assertNotFound();
        $provider->update(['verification_status' => 'verified']);
        $this->postJson('/api/jobs/'.$course->post_id.'/apply')->assertNotFound();
        $training->update(['status' => 'closed']);
        $this->postJson('/api/jobs/'.$training->post_id.'/apply')->assertNotFound();
        $provider->update(['provider_type' => 'course_provider', 'is_active' => false]);
        $this->postJson('/api/jobs/'.$course->post_id.'/apply')->assertNotFound();

        $this->assertDatabaseCount('applications', 0);
        $this->assertDatabaseCount('jobs', 0);
        $this->assertDatabaseCount('notifications', 0);
        $this->assertNull($training->fresh()->job_id);
        $this->assertNull($course->fresh()->job_id);
    }

    public function test_successful_applications_and_changes_notify_only_the_right_accounts(): void
    {
        $provider = $this->provider();
        $student = $this->student();
        $training = $this->makePost($provider, 'internship', 'Training');
        $courseProvider = $this->provider();
        $courseProvider->update(['provider_type' => 'course_provider']);
        $course = $this->makePost($courseProvider, 'course', 'Free course');
        Sanctum::actingAs($student, ['role:seeker']);
        $this->postJson('/api/jobs/'.$training->post_id.'/apply')->assertCreated();
        $this->postJson('/api/jobs/'.$training->post_id.'/apply')->assertStatus(409);
        $this->assertSame(1, $provider->notifications()->where('type', 'training_application')->count());
        $this->assertSame(0, $student->notifications()->count());

        $this->postJson('/api/jobs/'.$course->post_id.'/apply')->assertCreated();
        $this->postJson('/api/jobs/'.$course->post_id.'/apply')->assertStatus(409);
        $this->assertSame(1, $student->notifications()->where('type', 'course_enrolled_student')->count());
        $this->assertSame(1, $courseProvider->notifications()->where('type', 'course_enrolled_provider')->count());

        $applicationId = DB::table('applications')->where('job_post_id', $training->post_id)->value('application_id');
        Sanctum::actingAs($provider, ['role:company']);
        $url = '/api/company/applications/'.$applicationId.'/status';
        $this->patchJson($url, ['status' => 'Shortlisted'])->assertOk();
        $this->patchJson($url, ['status' => 'Shortlisted'])->assertOk();
        $this->patchJson($url, ['status' => 'Unknown'])->assertUnprocessable();
        $this->assertSame(1, $student->notifications()->where('type', 'application_status')->count());
        $firstInterview = now()->addDays(2)->toDateTimeString();
        $this->patchJson($url, ['status' => 'Interview Scheduled', 'interview_date' => $firstInterview, 'company_notes' => 'Private note'])->assertOk();
        $this->assertSame(1, $student->notifications()->where('type', 'interview_updated')->count());
        $secondInterview = now()->addDays(3)->toDateTimeString();
        $this->patchJson($url, ['status' => 'Interview Scheduled', 'interview_date' => $secondInterview])->assertOk();
        $this->patchJson($url, ['status' => 'Interview Scheduled', 'interview_date' => $secondInterview])->assertOk();
        $this->assertSame(2, $student->notifications()->where('type', 'interview_updated')->count());
        $details = $student->notifications()->where('type', 'interview_updated')->first()->data;
        $this->assertArrayNotHasKey('company_notes', $details);
        $this->assertArrayNotHasKey('interview_link', $details);
    }

    public function test_leaving_an_interview_clears_the_schedule_once_and_keeps_notes_private(): void
    {
        $provider = $this->provider();
        $student = $this->student();
        $post = $this->makePost($provider, 'internship', 'Training');
        Sanctum::actingAs($student, ['role:seeker']);
        $id = $this->postJson('/api/jobs/'.$post->post_id.'/apply')->assertCreated()->json('data.id');
        $url = '/api/company/applications/'.$id.'/status';
        $schedule = [
            'status' => 'Interview Scheduled', 'interview_date' => now()->addDay()->toDateTimeString(),
            'interview_link' => 'https://example.test/interview', 'company_notes' => 'Private note',
        ];
        Sanctum::actingAs($provider, ['role:company']);
        $this->patchJson($url, $schedule)->assertOk();
        Sanctum::actingAs($student, ['role:seeker']);
        $this->getJson('/api/seeker/applications')->assertOk()
            ->assertJsonPath('data.items.0.interview_link', $schedule['interview_link'])
            ->assertJsonMissingPath('data.items.0.company_notes');

        Sanctum::actingAs($provider, ['role:company']);
        $this->patchJson($url, ['status' => 'Rejected'])->assertOk()
            ->assertJsonPath('data.company_notes', 'Private note');
        $this->assertDatabaseHas('applications', [
            'application_id' => $id, 'interview_date' => null, 'interview_link' => null,
        ]);
        $this->patchJson($url, ['status' => 'Rejected', 'interview_date' => null, 'interview_link' => null])->assertOk();
        $this->assertSame(1, $student->notifications()->where('type', 'application_status')->count());
        $this->assertSame(1, $student->notifications()->where('type', 'interview_updated')->count());

        // Older rejected applications can still have a schedule stored.
        DB::table('applications')->where('application_id', $id)->update([
            'interview_date' => $schedule['interview_date'], 'interview_link' => $schedule['interview_link'],
        ]);
        Sanctum::actingAs($student, ['role:seeker']);
        $this->getJson('/api/seeker/applications')->assertOk()
            ->assertJsonPath('data.items.0.status', 'Rejected')
            ->assertJsonPath('data.items.0.interview_date', null)
            ->assertJsonPath('data.items.0.interview_link', null)
            ->assertJsonMissingPath('data.items.0.company_notes');
    }

    public function test_verification_and_new_publication_are_transition_based_and_path_only(): void
    {
        $admin = $this->admin();
        $provider = $this->provider('unverified');
        $student = $this->student();
        $other = $this->student();
        $pathId = DB::table('career_paths')->insertGetId(['slug' => 'fullstack', 'name_ar' => 'تطوير', 'name_en' => 'Development']);
        $student->update(['target_career_path_id' => $pathId]);
        Sanctum::actingAs($provider, ['role:company']);
        $this->postJson('/api/company/verify-request')->assertOk();
        $this->postJson('/api/company/verify-request')->assertUnprocessable();
        $this->assertSame(1, $admin->notifications()->where('type', 'verification_requested')->count());

        Sanctum::actingAs($admin, ['role:admin']);
        $url = '/api/admin/companies/'.$provider->company_id.'/verify';
        $this->patchJson($url, ['verification_status' => 'verified'])->assertOk();
        $this->patchJson($url, ['verification_status' => 'verified'])->assertOk();
        $this->assertSame(1, $provider->notifications()->where('type', 'verification_decided')->count());

        $this->patchJson($url, ['verification_status' => 'unverified'])->assertOk();
        $this->patchJson($url, ['verification_status' => 'unverified'])->assertOk();
        $this->assertSame(2, $provider->notifications()->where('type', 'verification_decided')->count());
        $this->patchJson($url, ['verification_status' => 'verified'])->assertOk();

        $post = app(JobService::class)->createPost($provider->fresh(), [
            'title' => 'Path training', 'content' => 'Content', 'status' => 'active',
            'target_major_codes' => ['CS'], 'target_career_path_slugs' => ['fullstack'],
        ]);
        $this->assertSame(1, $student->notifications()->where('type', 'new_opportunity')->count());
        $this->assertSame(0, $other->notifications()->count());
        app(JobService::class)->updatePost($provider->fresh(), $post->post_id, ['title' => 'Edited title']);
        $this->assertSame(1, $student->notifications()->where('type', 'new_opportunity')->count());
        app(JobService::class)->updatePost($provider->fresh(), $post->post_id, ['status' => 'closed']);
        app(JobService::class)->updatePost($provider->fresh(), $post->post_id, ['status' => 'active']);
        $this->assertSame(1, $student->notifications()->where('type', 'new_opportunity')->count());

        $adminPost = JobPost::create([
            'company_id' => $provider->company_id, 'title' => 'Admin publication',
            'content' => 'Content', 'post_type' => 'internship', 'status' => 'closed',
            'target_career_path_slugs' => ['fullstack'],
        ]);
        app(AdminService::class)->updateJobPost($adminPost, ['status' => 'active']);
        $this->assertSame(2, $student->notifications()->where('type', 'new_opportunity')->count());
    }

    private function student(): Seeker
    {
        return Seeker::create([
            'first name' => 'Test', 'last name' => 'Student', 'email' => uniqid().'@example.test',
            'hashed password' => '', 'password' => 'SecretPassword1!', 'headline' => '',
            'biography' => '', 'linkedIn url' => '', 'skills' => '[]', 'location' => '', 'major' => '',
        ]);
    }

    private function provider(string $status = 'verified'): Company
    {
        return Company::create([
            'company_name' => 'Provider', 'industry' => 'IT', 'description' => '', 'location' => 'Amman',
            'email' => uniqid().'@example.test', 'verification_status' => $status,
            'provider_type' => 'internship_provider', 'is_active' => true,
        ]);
    }

    private function admin(): Admin
    {
        return Admin::create(['username' => 'admin', 'email' => uniqid().'@example.test', 'role' => 'admin', 'is_active' => true]);
    }

    private function makePost(Company $company, string $type, string $title): JobPost
    {
        return JobPost::create([
            'company_id' => $company->company_id, 'title' => $title, 'content' => 'Content',
            'post_type' => $type, 'status' => 'active',
            'course_fee_amount' => $type === 'course' ? 0 : null, 'course_fee_currency' => $type === 'course' ? 'JOD' : null,
        ]);
    }
}
