<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\JobPost;
use App\Models\Seeker;
use App\Services\ResumeTextExtractor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CoreBusinessApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_jobs_only_include_active_posts_from_verified_active_companies_and_filter_type_before_pagination(): void
    {
        $category = Category::query()->create(['category_name' => 'Engineering']);
        $verified = $this->makeCompany('verified@example.com', 'verified');
        $verified->forceFill(['logo_url' => 'https://example.com/logo.png'])->save();
        $unverified = $this->makeCompany('unverified@example.com');
        $inactive = $this->makeCompany('inactive@example.com', 'verified');
        $inactive->forceFill(['is_active' => false])->save();

        foreach ([
            [$verified, 'Visible engineer', 'Full-time', 'active'],
            [$verified, 'Different type', 'Part-time', 'active'],
            [$verified, 'Closed engineer', 'Full-time', 'closed'],
            [$unverified, 'Unverified engineer', 'Full-time', 'active'],
            [$inactive, 'Inactive company engineer', 'Full-time', 'active'],
        ] as [$company, $title, $type, $status]) {
            $job = Job::query()->create([
                'company_id' => $company->company_id, 'category_id' => $category->category_id,
                'title' => $title, 'description' => $title, 'location' => 'Amman',
                'job_type' => $type, 'required_skills' => '[]',
            ]);
            JobPost::query()->create([
                'company_id' => $company->company_id, 'job_id' => $job->job_id,
                'title' => $title, 'content' => $title, 'post_type' => 'job', 'status' => $status,
            ]);
        }

        $this->getJson('/api/jobs?job_type=Full-time')->assertOk()
            ->assertJsonCount(1, 'data.items')
            ->assertJsonPath('data.pagination.total', 1)
            ->assertJsonPath('data.items.0.title', 'Visible engineer')
            ->assertJsonPath('data.items.0.company.name', 'Sample Employer')
            ->assertJsonPath('data.items.0.company.image_url', 'https://example.com/logo.png')
            ->assertJsonPath('data.items.0.company.verification_status', 'verified');
    }

    public function test_seeker_profile_updates_score_and_resume_upload_extracts_text(): void
    {
        Storage::fake('local');
        $category = Category::query()->create(['category_name' => 'Information Technology']);
        $seeker = $this->makeSeeker($category);
        Sanctum::actingAs($seeker, ['role:seeker']);

        $this->getJson('/api/seeker/profile')->assertOk()->assertJsonPath('data.profile_strength', 18);

        $this->putJson('/api/seeker/profile', [
            'headline' => 'Software engineer',
            'major' => 'Computer Science',
            'category_id' => $category->category_id,
            'biography' => 'Backend engineer with internship experience.',
            'skills' => ['PHP', 'Laravel', 'SQL'],
            'location' => 'Amman',
        ])->assertOk()->assertJsonPath('data.profile_strength', 65);

        $this->putJson('/api/seeker/profile', ['city' => '   '])
            ->assertOk()->assertJsonPath('data.profile_strength', 57)
            ->assertJsonPath('data.city', null);
        $this->putJson('/api/seeker/profile', ['city' => 'Amman'])
            ->assertOk()->assertJsonPath('data.profile_strength', 65)
            ->assertJsonPath('data.city', 'Amman');

        $this->mock(ResumeTextExtractor::class, fn ($mock) => $mock->shouldReceive('extract')->once()->andReturn('PHP and Laravel project experience.'));
        $response = $this->postJson('/api/seeker/cv', [
            'resume' => UploadedFile::fake()->create('candidate.pdf', 120, 'application/pdf'),
        ]);

        $response->assertOk()->assertJsonPath('data.has_cv', true)->assertJsonPath('data.profile_strength', 70);
        $this->assertDatabaseHas('seeker', [
            'seeker_id' => $seeker->seeker_id,
            'parsed_cv_text' => 'PHP and Laravel project experience.',
        ]);
        Storage::disk('local')->assertExists($response->json('data.cv_path'));

        $this->postJson('/api/seeker/cv', [
            'resume' => UploadedFile::fake()->create('notes.txt', 10, 'text/plain'),
        ])->assertUnprocessable()->assertJsonPath('status', 'error')->assertJsonStructure(['errors' => ['resume']]);
    }

    public function test_public_category_filter_is_applied_before_pagination(): void
    {
        $company = $this->makeCompany(verificationStatus: 'verified');
        $category = Category::query()->create(['category_name' => 'Engineering']);
        $other = Category::query()->create(['category_name' => 'Medicine']);
        foreach (range(1, 16) as $number) {
            $this->makePaginationPost($company, $category, "Role $number");
        }
        $this->makePaginationPost($company, $other, 'Other role');

        $this->getJson('/api/jobs?category_terms[]=engineering&page=2')->assertOk()
            ->assertJsonPath('data.pagination.total', 16)
            ->assertJsonPath('data.pagination.last_page', 2)
            ->assertJsonPath('data.items.0.title', 'Role 1')
            ->assertJsonCount(1, 'data.items');
        $this->getJson('/api/jobs?category_id='.$category->category_id)->assertOk()
            ->assertJsonPath('data.pagination.total', 16);
        $this->getJson('/api/jobs?keyword=Engineering&page=2')->assertOk()
            ->assertJsonPath('data.pagination.total', 16)->assertJsonCount(1, 'data.items');
    }

    public function test_seeker_application_pages_filter_before_pagination_and_keep_global_summary(): void
    {
        $company = $this->makeCompany();
        $category = Category::query()->create(['category_name' => 'Engineering']);
        $seeker = $this->makeSeeker($category);
        $other = $this->makeSeeker($category, email: 'other@example.test');
        $firstPost = null;
        foreach (range(1, 17) as $number) {
            $post = $this->makePaginationPost($company, $category, "Role $number");
            $firstPost ??= $post;
            Application::query()->create([
                'seeker_id' => $seeker->seeker_id, 'job_id' => $post->job_id, 'job_post_id' => $post->post_id,
                'status' => $number === 17 ? 'Shortlisted' : 'pending', 'applied_at' => now(),
            ]);
        }
        Application::query()->create([
            'seeker_id' => $other->seeker_id, 'job_id' => $firstPost->job_id, 'job_post_id' => $firstPost->post_id,
            'status' => 'pending', 'applied_at' => now(),
        ]);
        Sanctum::actingAs($seeker, ['role:seeker']);

        $this->getJson('/api/seeker/applications?status=Pending&page=2')->assertOk()
            ->assertJsonPath('data.pagination.total', 16)->assertJsonPath('data.pagination.per_page', 15)
            ->assertJsonCount(1, 'data.items')->assertJsonPath('data.items.0.job.id', $firstPost->post_id)
            ->assertJsonPath('data.summary', ['total' => 17, 'review' => 16, 'shortlisted' => 1]);
        $this->getJson('/api/seeker/applications?job_post_ids[]='.$firstPost->post_id)->assertOk()
            ->assertJsonPath('data.pagination.total', 1)->assertJsonMissingPath('data.summary');
        $this->getJson('/api/seeker/applications?job_post_ids=invalid')->assertUnprocessable();
    }

    private function makePaginationPost(Company $company, Category $category, string $title): JobPost
    {
        $job = Job::query()->create([
            'company_id' => $company->company_id, 'category_id' => $category->category_id,
            'title' => $title, 'description' => $title, 'location' => 'Amman',
            'job_type' => 'Full-time', 'required_skills' => '[]',
        ]);

        return JobPost::query()->create([
            'company_id' => $company->company_id, 'job_id' => $job->job_id, 'category_id' => $category->category_id,
            'title' => $title, 'content' => $title, 'post_type' => 'job', 'status' => 'active',
        ]);
    }

    public function test_company_can_manage_job_posts_and_submit_verification_request(): void
    {
        $category = Category::query()->create(['category_name' => 'Engineering']);
        $company = $this->makeCompany();
        Sanctum::actingAs($company, ['role:company']);

        $this->putJson('/api/company/profile', [
            'about' => 'We build resilient infrastructure.',
            'culture' => 'Collaborative engineering teams.',
            'website' => 'https://example.test',
        ])->assertOk()->assertJsonPath('data.profile_score', 100);

        $this->postJson('/api/company/verify-request')
            ->assertOk()->assertJsonPath('data.verification_status', 'pending');

        $company->update(['verification_status' => 'verified']);

        $created = $this->postJson('/api/company/jobs', [
            'title' => 'Civil Engineer',
            'content' => 'Design and review structures.',
            'category_id' => $category->category_id,
            'location' => 'Amman',
            'job_type' => 'Full-time',
            'required_skills' => ['AutoCAD', 'Structural Analysis'],
            'experience_level' => 'Entry',
            'salary_min' => 700,
            'salary_max' => 1200,
        ])->assertCreated()->assertJsonPath('data.status', 'active');
        $postId = $created->json('data.id');

        $this->getJson('/api/company/jobs')->assertOk()->assertJsonPath('data.items.0.id', $postId);
        $this->patchJson('/api/company/jobs/'.$postId, ['status' => 'closed'])
            ->assertOk()->assertJsonPath('data.status', 'closed');
        $this->deleteJson('/api/company/jobs/'.$postId)->assertOk();
        $this->assertDatabaseMissing('job_posts', ['post_id' => $postId]);
    }

    public function test_company_master_profile_round_trips_without_losing_existing_culture(): void
    {
        $company = $this->makeCompany();
        $company->update(['culture' => 'Mentoring across disciplines.']);
        Sanctum::actingAs($company, ['role:company']);

        $this->putJson('/api/company/profile', [
            'location' => 'Amman, Jordan',
            'master_profile' => [
                'username' => 'recruiting-team',
                'phone_country_code' => '+962',
                'phone_number' => '0790000000',
                'headquarters_city' => 'Amman',
                'headquarters_country' => 'Jordan',
                'founded_date' => '2015-06-01',
                'founded_year' => 2015,
                'company_size' => '11-50',
                'business_model' => 'b2b',
                'workflow' => 'project',
                'work_mode' => 'hybrid',
                'tools' => ['AutoCAD', 'Site surveys'],
                'benefits' => ['Mentoring'],
            ],
        ])->assertOk()->assertJsonPath('data.culture', 'Mentoring across disciplines.')
            ->assertJsonPath('data.master_profile.tools.0', 'AutoCAD');

        $this->putJson('/api/company/profile', ['master_profile' => ['work_mode' => 'remote']])
            ->assertOk()->assertJsonPath('data.master_profile.work_mode', 'remote')
            ->assertJsonPath('data.master_profile.username', 'recruiting-team')
            ->assertJsonPath('data.culture', 'Mentoring across disciplines.');
        $this->getJson('/api/company/profile')->assertOk()
            ->assertJsonPath('data.master_profile.benefits.0', 'Mentoring');

        $this->putJson('/api/company/profile', ['culture' => 'Flexible teams in every field.'])
            ->assertOk()->assertJsonPath('data.culture', 'Flexible teams in every field.')
            ->assertJsonPath('data.master_profile.work_mode', 'remote');

        $this->putJson('/api/company/profile', ['master_profile' => ['company_size' => 'unknown']])
            ->assertUnprocessable()->assertJsonValidationErrors('master_profile.company_size');
        $this->putJson('/api/company/profile', ['master_profile' => ['phone_number' => '790000000']])
            ->assertUnprocessable()->assertJsonValidationErrors('master_profile.phone_number');
        $this->putJson('/api/company/profile', ['master_profile' => ['phone_number' => '1234567890']])
            ->assertOk()->assertJsonPath('data.master_profile.phone_number', '1234567890');
        $this->putJson('/api/company/profile', ['master_profile' => ['founded_date' => '2099-01-01']])
            ->assertUnprocessable()->assertJsonValidationErrors('master_profile.founded_date');
    }

    public function test_job_discovery_application_and_groq_report_are_persisted(): void
    {
        $category = Category::query()->create(['category_name' => 'Information Technology']);
        $company = $this->makeCompany(verificationStatus: 'verified');
        Sanctum::actingAs($company, ['role:company']);
        $post = $this->postJson('/api/company/jobs', [
            'title' => 'Laravel Developer',
            'content' => 'Build PHP and Laravel APIs.',
            'category_id' => $category->category_id,
            'location' => 'Amman',
            'job_type' => 'Full-time',
            'required_skills' => ['PHP', 'Laravel'],
            'salary_min' => 900,
            'salary_max' => 1500,
        ])->assertCreated()->json('data.id');

        Http::fake([
            'https://api.groq.com/openai/v1/chat/completions' => Http::response([
                'choices' => [[
                    'message' => ['content' => json_encode([
                        'match_percentage' => 88,
                        'strengths' => ['Strong PHP experience'],
                        'weaknesses' => ['No formal certification'],
                        'interview_questions' => ['Describe a Laravel API you built.'],
                    ], JSON_THROW_ON_ERROR)],
                ]],
            ]),
        ]);
        config(['services.groq.key' => 'test-groq-key', 'services.groq.model' => 'gpt-oss-20b']);

        $this->getJson('/api/jobs?keyword=Laravel&category_id='.$category->category_id.'&location=Amman&salary_min=800&job_type=Full-time')
            ->assertOk()->assertJsonPath('data.items.0.id', $post)
            ->assertJsonPath('data.items.0.company.name', 'Sample Employer')
            ->assertJsonPath('data.items.0.company.verification_status', 'verified');

        $seeker = $this->makeSeeker($category, 'Samira', 'Hassan', 'samira@example.com');
        $seeker->forceFill([
            'skills' => '["PHP","Laravel"]',
            'major' => 'Computer Science',
            'parsed_cv_text' => 'Built a Laravel API and used PHP in production.',
        ])->save();
        Sanctum::actingAs($seeker, ['role:seeker']);

        $applied = $this->postJson('/api/jobs/'.$post.'/apply')->assertCreated()
            ->assertJsonPath('data.status', 'Applied')
            ->assertJsonPath('data.match_percentage', 88)
            ->assertJsonPath('data.strengths.0', 'Strong PHP experience');
        $this->assertDatabaseHas('applications', [
            'application_id' => $applied->json('data.id'),
            'job_post_id' => $post,
            'match_percentage' => 88,
        ]);
        $this->assertDatabaseHas('matching_jobs', ['seeker_id' => $seeker->seeker_id, 'job_post_id' => $post, 'match_percentage' => 88]);

        $this->postJson('/api/jobs/'.$post.'/apply')->assertConflict();
        $this->getJson('/api/seeker/applications')->assertOk()->assertJsonPath('data.items.0.status', 'Applied');
        $this->getJson('/api/seeker/recommendations')->assertOk()->assertJsonPath('data.items.0.match_percentage', 88);
        $this->getJson('/api/seeker/recommendations?refresh=1')->assertOk();
        $this->getJson('/api/seeker/recommendations?refresh=1')->assertStatus(402)
            ->assertJsonPath('code', 'AI_QUOTA_EXCEEDED');
        Http::assertSent(fn ($request): bool => str_contains($request->url(), '/chat/completions') && $request['model'] === 'openai/gpt-oss-20b');

        Sanctum::actingAs($company, ['role:company']);
        $this->getJson('/api/company/jobs/'.$post.'/applicants')
            ->assertOk()->assertJsonPath('data.items.0.match_percentage', 88);
        $this->patchJson('/api/company/applications/'.$applied->json('data.id').'/status', ['status' => 'Interview Scheduled', 'interview_date' => now()->addDay()->toDateTimeString()])
            ->assertOk()->assertJsonPath('data.status', 'Interview Scheduled');
    }

    public function test_admin_can_review_verification_and_moderate_users_and_jobs(): void
    {
        $category = Category::query()->create(['category_name' => 'Business']);
        $company = $this->makeCompany('review@example.com', 'pending');
        $seeker = $this->makeSeeker($category);
        $admin = Admin::query()->create([
            'username' => 'Admin User', 'email' => 'admin-business@example.com',
            'role' => 'admin', 'password' => 'secret-password',
        ]);
        Sanctum::actingAs($admin, ['role:admin']);

        $this->getJson('/api/admin/stats')->assertOk()->assertJsonPath('data.total_seekers', 1);
        $this->getJson('/api/admin/verifications')->assertOk()->assertJsonPath('data.items.0.verification_status', 'pending');
        $this->patchJson('/api/admin/companies/'.$company->company_id.'/verify', ['verification_status' => 'verified'])
            ->assertOk()->assertJsonPath('data.verification_status', 'verified');
        $this->deleteJson('/api/admin/users/seeker/'.$seeker->seeker_id)
            ->assertOk()->assertJsonPath('data.is_active', false);
        $this->assertDatabaseHas('seeker', ['seeker_id' => $seeker->seeker_id, 'is_active' => false]);

        $post = JobPost::query()->create([
            'company_id' => $company->company_id, 'title' => 'Business Analyst', 'content' => 'Review business data.',
            'post_type' => 'job', 'status' => 'active',
        ]);
        $this->getJson('/api/admin/job-posts')->assertOk()->assertJsonPath('data.items.0.id', $post->post_id);
        $this->deleteJson('/api/admin/job-posts/'.$post->post_id)->assertOk();
        $this->assertDatabaseMissing('job_posts', ['post_id' => $post->post_id]);
    }

    public function test_application_uses_structured_fallback_when_groq_key_is_missing(): void
    {
        $category = Category::query()->create(['category_name' => 'Engineering']);
        $company = $this->makeCompany();
        $post = JobPost::query()->create([
            'company_id' => $company->company_id,
            'title' => 'Civil Engineer',
            'content' => 'Use structural analysis and AutoCAD.',
            'post_type' => 'job',
            'status' => 'active',
        ]);
        $seeker = $this->makeSeeker($category, 'Rana', 'Khalil', 'rana@example.com');
        $seeker->forceFill(['major' => 'Civil Engineering', 'skills' => '["AutoCAD"]'])->save();
        config(['services.groq.key' => '']);
        Sanctum::actingAs($seeker, ['role:seeker']);

        $this->postJson('/api/jobs/'.$post->post_id.'/apply')
            ->assertCreated()
            ->assertJsonStructure(['data' => ['match_percentage', 'strengths', 'weaknesses', 'interview_questions']]);
        $this->assertDatabaseHas('applications', ['job_post_id' => $post->post_id]);
    }

    private function makeCompany(string $email = 'company@example.com', string $verificationStatus = 'unverified'): Company
    {
        return Company::query()->create([
            'company_name' => 'Sample Employer',
            'industry' => 'Engineering',
            'description' => 'Infrastructure company.',
            'location' => 'Amman',
            'email' => $email,
            'password' => 'secret-password',
            'verification_status' => $verificationStatus,
        ]);
    }

    private function makeSeeker(Category $category, string $first = 'Test', string $last = 'Candidate', string $email = 'candidate@example.com'): Seeker
    {
        return Seeker::query()->create([
            'first name' => $first,
            'last name' => $last,
            'email' => $email,
            'hashed password' => '',
            'password' => 'secret-password',
            'headline' => '',
            'biography' => '',
            'resume url' => '',
            'linkedIn url' => '',
            'skills' => '[]',
            'location' => '',
            'major' => '',
            'category_id' => $category->category_id,
        ]);
    }
}
