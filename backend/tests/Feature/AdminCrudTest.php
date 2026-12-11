<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\JobPost;
use App\Models\Seeker;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminCrudTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Sanctum::actingAs(Admin::query()->create([
            'username' => 'Moderator', 'email' => 'moderator@example.com', 'role' => 'admin', 'password' => 'secret-password',
        ]), ['role:admin']);
    }

    public function test_admin_can_manage_categories_and_linked_category_deletion_is_blocked(): void
    {
        $category = $this->postJson('/api/admin/categories', ['category_name' => 'Humanities'])
            ->assertCreated()->assertJsonPath('data.category_name', 'Humanities')->json('data.id');
        $this->getJson('/api/admin/categories?search=human&per_page=1')->assertOk()
            ->assertJsonPath('data.items.0.id', $category)->assertJsonPath('data.pagination.per_page', 1);
        $this->patchJson('/api/admin/categories/'.$category, ['category_name' => 'Social Sciences'])
            ->assertOk()->assertJsonPath('data.category_name', 'Social Sciences');

        $company = $this->company();
        Job::query()->create(['company_id' => $company->company_id, 'category_id' => $category, 'title' => 'Researcher', 'description' => 'Research', 'location' => 'Amman', 'job_type' => 'Full-time', 'required_skills' => '[]']);
        $this->deleteJson('/api/admin/categories/'.$category)->assertConflict();
        $unused = Category::query()->create(['category_name' => 'Unused']);
        $this->deleteJson('/api/admin/categories/'.$unused->category_id)->assertOk();
        $postOnlyCategory = Category::query()->create(['category_name' => 'Post Only']);
        JobPost::query()->create(['company_id' => $company->company_id, 'category_id' => $postOnlyCategory->category_id, 'title' => 'Independent Post', 'content' => 'Post', 'status' => 'active']);
        $this->deleteJson('/api/admin/categories/'.$postOnlyCategory->category_id)->assertConflict();
    }

    public function test_admin_can_manage_standard_jobs_with_search_and_category_filter(): void
    {
        $category = Category::query()->create(['category_name' => 'Medicine']);
        $company = $this->company();
        $jobId = $this->postJson('/api/admin/jobs', [
            'company_id' => $company->company_id, 'category_id' => $category->category_id, 'title' => 'Clinical Researcher',
            'description' => 'Research role', 'location' => 'Amman', 'job_type' => 'Full-time',
        ])->assertCreated()->json('data.id');
        $this->getJson('/api/admin/jobs?search=clinical&category_id='.$category->category_id)
            ->assertOk()->assertJsonPath('data.items.0.id', $jobId);
        $this->patchJson('/api/admin/jobs/'.$jobId, ['title' => 'Senior Clinical Researcher'])
            ->assertOk()->assertJsonPath('data.title', 'Senior Clinical Researcher');
        $this->deleteJson('/api/admin/jobs/'.$jobId)->assertOk();
        $this->assertDatabaseMissing('jobs', ['job_id' => $jobId]);
    }

    public function test_admin_can_create_update_and_filter_users_without_exposing_passwords(): void
    {
        $this->postJson('/api/admin/users', [
            'role' => 'seeker', 'name' => 'Weak Example', 'email' => 'weak@example.com', 'password' => 'weakpassword',
        ])->assertUnprocessable()->assertJsonValidationErrors('password');

        $seekerId = $this->postJson('/api/admin/users', [
            'role' => 'seeker', 'name' => 'Maya Khaled', 'email' => 'maya@example.com', 'password' => 'StrongPassword1!',
        ])->assertCreated()->assertJsonMissingPath('data.password')->json('data.id');
        $this->assertDatabaseHas('seeker', ['seeker_id' => $seekerId, 'email' => 'maya@example.com']);
        $this->getJson('/api/admin/users?search=maya&role=seeker&status=active')
            ->assertOk()->assertJsonPath('data.items.0.id', $seekerId)->assertJsonPath('data.pagination.total', 1);
        $this->patchJson('/api/admin/users/'.$seekerId, ['role' => 'seeker', 'name' => 'Maya Nasser', 'status' => 'inactive'])
            ->assertUnprocessable()->assertJsonValidationErrors('name');
        $this->patchJson('/api/admin/users/'.$seekerId, ['role' => 'seeker', 'status' => 'inactive'])
            ->assertOk()->assertJsonPath('data.name', 'Maya Khaled')->assertJsonPath('data.is_active', false);
        $this->postJson('/api/admin/users', [
            'role' => 'company', 'name' => 'Bright Labs', 'email' => 'maya@example.com', 'password' => 'StrongPassword1!',
        ])->assertUnprocessable()->assertJsonPath('status', 'error');
    }

    public function test_admin_can_filter_and_update_job_posts_and_stats_include_recent_activities(): void
    {
        $category = Category::query()->create(['category_name' => 'Business']);
        $company = $this->company();
        $job = Job::query()->create(['company_id' => $company->company_id, 'category_id' => $category->category_id, 'title' => 'Analyst', 'description' => 'Analyze data', 'location' => 'Amman', 'job_type' => 'Full-time', 'required_skills' => '[]']);
        $post = JobPost::query()->create(['company_id' => $company->company_id, 'job_id' => $job->job_id, 'title' => 'Business Analyst', 'content' => 'Analyze reports', 'post_type' => 'job', 'status' => 'active']);
        $seeker = Seeker::query()->create([
            'first name' => 'Omar', 'last name' => 'Saleh', 'email' => 'omar@example.com', 'hashed password' => '', 'password' => 'secret-password',
            'headline' => '', 'biography' => '', 'resume url' => '', 'linkedIn url' => '', 'skills' => '[]', 'location' => 'Amman', 'major' => 'Business', 'category_id' => $category->category_id,
        ]);
        Application::query()->create(['seeker_id' => $seeker->seeker_id, 'job_id' => $job->job_id, 'job_post_id' => $post->post_id, 'status' => 'Pending']);

        $this->getJson('/api/admin/job-posts?search=business&status=active&category_id='.$category->category_id.'&per_page=5')
            ->assertOk()->assertJsonPath('data.items.0.id', $post->post_id)->assertJsonPath('data.pagination.per_page', 5);
        $this->patchJson('/api/admin/job-posts/'.$post->post_id, ['title' => 'Senior Business Analyst', 'status' => 'closed', 'salary_min' => 1200, 'category_id' => $category->category_id, 'location' => 'Irbid'])
            ->assertOk()->assertJsonPath('data.title', 'Senior Business Analyst')->assertJsonPath('data.status', 'closed')
            ->assertJsonPath('data.location', 'Irbid')->assertJsonPath('data.category_id', $category->category_id);

        $stats = $this->getJson('/api/admin/stats')->assertOk()->assertJsonPath('data.total_applications', 1);
        $stats->assertJsonStructure(['data' => ['recent_activities' => [['type', 'occurred_at', 'description', 'entity_id']]]]);
        $this->assertSame('application', $stats->json('data.recent_activities.0.type'));
        $postActivity = collect($stats->json('data.recent_activities'))->firstWhere('type', 'job_post_published');
        $this->assertSame('Senior Business Analyst', $postActivity['description']);
    }

    public function test_admin_can_view_full_job_post_and_paginated_applicants(): void
    {
        $company = $this->company();
        $company->update(['verification_status' => 'verified', 'logo_url' => 'https://example.com/logo.png']);
        $category = Category::query()->create(['category_name' => 'Engineering']);
        $job = Job::query()->create([
            'company_id' => $company->company_id, 'category_id' => $category->category_id,
            'title' => 'Engineer', 'description' => 'Standard role', 'location' => 'Amman',
            'job_type' => 'Full-time', 'required_skills' => '["AutoCAD","Planning"]',
        ]);
        $post = JobPost::query()->create([
            'company_id' => $company->company_id, 'job_id' => $job->job_id,
            'title' => 'Civil Engineer', 'content' => 'Design bridges', 'status' => 'active',
            'salary_min' => 1000, 'salary_max' => 1500,
        ]);
        $seeker = Seeker::query()->create([
            'first name' => 'Maya', 'last name' => 'Saleh', 'email' => 'maya-job@example.com',
            'hashed password' => '', 'password' => 'secret-password', 'headline' => '',
            'biography' => '', 'resume url' => '', 'linkedIn url' => '', 'skills' => '[]',
            'location' => 'Amman', 'major' => 'Engineering',
        ]);
        for ($index = 0; $index < 12; $index++) {
            Application::query()->create([
                'seeker_id' => $seeker->seeker_id, 'job_id' => $job->job_id,
                'job_post_id' => $post->post_id, 'status' => 'Applied',
                'applied_at' => now()->subDays($index),
            ]);
        }

        $url = '/api/admin/job-posts/'.$post->post_id;
        $this->getJson($url.'?applicants_per_page=5&applicants_page=1')->assertOk()
            ->assertJsonPath('data.title', 'Civil Engineer')
            ->assertJsonPath('data.description', 'Design bridges')
            ->assertJsonPath('data.requirements.0', 'AutoCAD')
            ->assertJsonPath('data.specialization', 'Engineering')
            ->assertJsonPath('data.company.id', $company->company_id)
            ->assertJsonPath('data.company.verification_status', 'verified')
            ->assertJsonPath('data.applicants_count', 12)
            ->assertJsonPath('data.applicants.pagination.last_page', 3)
            ->assertJsonPath('data.applicants.items.0.seeker.id', $seeker->seeker_id)
            ->assertJsonPath('data.applicants.items.0.seeker.name', 'Maya Saleh')
            ->assertJsonCount(5, 'data.applicants.items');
        $this->getJson($url.'?applicants_per_page=5&applicants_page=3')->assertOk()
            ->assertJsonCount(2, 'data.applicants.items');
        $this->getJson('/api/admin/job-posts/999999')->assertNotFound();
        $this->getJson($url.'?applicants_per_page=51')->assertUnprocessable();
        Sanctum::actingAs($seeker, ['role:seeker']);
        $this->getJson($url)->assertForbidden();
    }

    public function test_company_profile_is_viewable_but_admin_can_only_change_account_status_and_review_verification_separately(): void
    {
        $company = $this->company();
        $company->update(['verification_status' => 'pending', 'website' => 'https://example.com', 'logo_url' => 'https://example.com/logo.png']);
        $category = Category::query()->create(['category_name' => 'Medicine']);
        $job = Job::query()->create(['company_id' => $company->company_id, 'category_id' => $category->category_id, 'title' => 'Analyst', 'description' => 'Analyze', 'location' => 'Amman', 'job_type' => 'Full-time', 'required_skills' => '[]']);
        JobPost::query()->create(['company_id' => $company->company_id, 'job_id' => $job->job_id, 'category_id' => $category->category_id, 'title' => 'Analyst', 'content' => 'Analyze', 'status' => 'active', 'salary_min' => 1000]);
        for ($index = 1; $index <= 11; $index++) {
            JobPost::query()->create(['company_id' => $company->company_id, 'title' => 'Post '.$index, 'content' => 'Details', 'status' => $index === 11 ? 'draft' : ($index % 2 ? 'closed' : 'active')]);
        }

        $this->getJson('/api/admin/users/company/'.$company->company_id.'?jobs_page=2&jobs_per_page=5')->assertOk()
            ->assertJsonPath('data.company_name', 'Test Company')
            ->assertJsonPath('data.image_url', 'https://example.com/logo.png')
            ->assertJsonPath('data.website', 'https://example.com')
            ->assertJsonPath('data.job_posts_summary.total', 12)
            ->assertJsonPath('data.job_posts_summary.active', 6)
            ->assertJsonPath('data.job_posts_summary.closed', 5)
            ->assertJsonPath('data.job_posts.pagination.current_page', 2)
            ->assertJsonPath('data.job_posts.pagination.last_page', 3)
            ->assertJsonCount(5, 'data.job_posts.items')
            ->assertJsonMissingPath('data.verification_document_path');
        $this->getJson('/api/admin/users/company/'.$company->company_id.'?jobs_page=3&jobs_per_page=5')->assertOk()
            ->assertJsonCount(2, 'data.job_posts.items')
            ->assertJsonPath('data.job_posts.items.1.title', 'Analyst')
            ->assertJsonPath('data.job_posts.items.1.category', 'Medicine')
            ->assertJsonPath('data.job_posts.items.1.job_type', 'Full-time')
            ->assertJsonPath('data.job_posts.items.1.salary_min', '1000.00')
            ->assertJsonPath('data.job_posts.items.1.applicants_count', 0);

        $this->patchJson('/api/admin/users/'.$company->company_id, ['role' => 'company', 'name' => 'Changed Company', 'status' => 'inactive'])
            ->assertUnprocessable()->assertJsonValidationErrors('name');
        $this->patchJson('/api/admin/users/'.$company->company_id, ['role' => 'company', 'verification_status' => 'verified'])
            ->assertUnprocessable()->assertJsonValidationErrors('verification_status');
        $this->patchJson('/api/admin/users/'.$company->company_id, ['role' => 'company', 'status' => 'inactive'])
            ->assertOk()->assertJsonPath('data.is_active', false);
        $this->assertSame('Test Company', $company->fresh()->company_name);

        $this->getJson('/api/admin/users?role=company&verification_status=pending')->assertOk()
            ->assertJsonPath('data.items.0.id', $company->company_id)
            ->assertJsonPath('data.pagination.total', 1);
        $this->patchJson('/api/admin/companies/'.$company->company_id.'/verify', ['verification_status' => 'verified'])
            ->assertOk()->assertJsonPath('data.verification_status', 'verified');
    }

    private function company(): Company
    {
        return Company::query()->create(['company_name' => 'Test Company', 'industry' => 'Research', 'description' => 'Company', 'location' => 'Amman', 'email' => 'company-'.uniqid().'@example.com', 'password' => 'secret-password']);
    }
}
