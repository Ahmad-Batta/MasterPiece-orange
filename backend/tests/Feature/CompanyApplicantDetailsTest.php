<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\JobPost;
use App\Models\Seeker;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CompanyApplicantDetailsTest extends TestCase
{
    use RefreshDatabase;

    public function test_company_sees_only_its_applicant_profile_without_private_fields(): void
    {
        $company = Company::create([
            'company_name' => 'Training Provider', 'industry' => 'Technology',
            'description' => 'Training', 'location' => 'Amman', 'email' => 'owner@example.test',
        ]);
        $otherCompany = Company::create([
            'company_name' => 'Other Provider', 'industry' => 'Technology',
            'description' => 'Other', 'location' => 'Irbid', 'email' => 'other@example.test',
        ]);
        $category = Category::create(['category_name' => 'Technology']);
        $job = Job::create([
            'company_id' => $company->company_id, 'category_id' => $category->category_id,
            'title' => 'Web Development', 'description' => 'Training', 'location' => 'Amman',
            'job_type' => 'Training', 'required_skills' => '[]',
        ]);
        $post = JobPost::create([
            'company_id' => $company->company_id, 'job_id' => $job->job_id,
            'title' => 'Web Development Training', 'content' => 'Training details',
            'post_type' => 'internship', 'status' => 'active',
        ]);
        $seeker = Seeker::create([
            'first name' => 'Maya', 'last name' => 'Saleh', 'email' => 'maya@example.test',
            'hashed password' => '', 'password' => 'password123',
            'headline' => 'Web learner', 'biography' => 'I enjoy building websites.',
            'resume url' => '', 'linkedIn url' => 'https://example.test/maya',
            'skills' => '["React","PHP"]', 'location' => 'Amman', 'major' => 'Computer Science',
            'category_id' => $category->category_id,
        ]);
        $application = Application::create([
            'seeker_id' => $seeker->seeker_id, 'job_id' => $job->job_id,
            'job_post_id' => $post->post_id, 'status' => 'Applied', 'applied_at' => now(),
        ]);
        $url = '/api/company/applications/'.$application->application_id;

        Sanctum::actingAs($company, ['role:company']);
        $this->getJson($url)->assertOk()
            ->assertJsonPath('data.job.title', 'Web Development Training')
            ->assertJsonPath('data.candidate_profile.name', 'Maya Saleh')
            ->assertJsonPath('data.candidate_profile.skills.0', 'React')
            ->assertJsonPath('data.candidate_profile.bio', 'I enjoy building websites.')
            ->assertJsonCount(0, 'data.application_responses')
            ->assertJsonMissingPath('data.candidate_profile.password')
            ->assertJsonMissingPath('data.candidate_profile.parsed_cv_text');

        Sanctum::actingAs($otherCompany, ['role:company']);
        $this->getJson($url)->assertNotFound();

        Sanctum::actingAs($seeker, ['role:seeker']);
        $this->getJson($url)->assertForbidden();
    }
}
