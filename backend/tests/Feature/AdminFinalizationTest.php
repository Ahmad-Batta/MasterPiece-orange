<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\JobPost;
use App\Models\MatchingJob;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\PlatformSetting;
use App\Models\Seeker;
use App\Services\AdminService;
use App\Services\CompanyService;
use Database\Seeders\PlansSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminFinalizationTest extends TestCase
{
    use RefreshDatabase;

    private function admin(string $name = 'Owner'): Admin
    {
        return Admin::query()->create(['username' => $name, 'email' => strtolower($name).'@example.com', 'role' => 'admin', 'password' => 'password123']);
    }

    private function company(string $name): Company
    {
        return Company::query()->create(['company_name' => $name, 'industry' => 'Engineering', 'description' => 'Original description', 'website' => 'https://example.com', 'location' => 'Amman', 'verification_status' => 'unverified', 'email' => strtolower($name).'@example.com', 'password' => 'password123']);
    }

    public function test_admin_can_view_seeker_profile_and_history_but_cannot_edit_professional_details(): void
    {
        $company = $this->company('Employer');
        $category = Category::query()->create(['category_name' => 'Engineering']);
        $job = Job::query()->create(['company_id' => $company->company_id, 'category_id' => $category->category_id, 'title' => 'Engineer', 'description' => 'Role', 'location' => 'Amman', 'job_type' => 'Full-time', 'required_skills' => '[]']);
        $post = JobPost::query()->create(['company_id' => $company->company_id, 'job_id' => $job->job_id, 'title' => 'Civil Engineer', 'content' => 'Role', 'status' => 'active']);
        $seeker = Seeker::query()->create([
            'first name' => 'Maya', 'last name' => 'Saleh', 'email' => 'maya@example.com',
            'hashed password' => '', 'password' => 'password123', 'headline' => 'Graduate engineer',
            'biography' => 'Interested in structures', 'resume url' => '', 'linkedIn url' => '',
            'skills' => '["AutoCAD"]', 'location' => 'Amman', 'major' => 'Civil Engineering',
            'category_id' => $category->category_id,
            'education' => [['degree' => 'BSc', 'institution' => 'University', 'graduation_year' => '2026']],
            'experience' => [['role' => 'Intern', 'company' => 'Builder']],
            'projects' => [
                ['title' => 'Bridge Study', 'bullets' => ['Modeled a pedestrian bridge.', 'Presented the findings.']],
                ['title' => 'Energy Study', 'description' => "Analyzed energy use.\nShared recommendations."],
            ],
        ]);
        Application::query()->create(['seeker_id' => $seeker->seeker_id, 'job_id' => $job->job_id, 'job_post_id' => $post->post_id, 'status' => 'Applied', 'applied_at' => now()]);
        for ($index = 1; $index <= 11; $index++) {
            Application::query()->create(['seeker_id' => $seeker->seeker_id, 'job_id' => $job->job_id, 'job_post_id' => $post->post_id, 'status' => $index % 2 ? 'Shortlisted' : 'Rejected', 'applied_at' => now()->subDays($index)]);
        }
        Sanctum::actingAs($this->admin(), ['role:admin']);
        $url = '/api/admin/users/seeker/'.$seeker->seeker_id;
        $this->getJson($url.'?applications_page=1&applications_per_page=5')->assertOk()
            ->assertJsonPath('data.name', 'Maya Saleh')
            ->assertJsonPath('data.education.0.institution', 'University')
            ->assertJsonPath('data.experience.0.role', 'Intern')
            ->assertJsonPath('data.projects.0.description', "Modeled a pedestrian bridge.\nPresented the findings.")
            ->assertJsonPath('data.projects.1.description', "Analyzed energy use.\nShared recommendations.")
            ->assertJsonPath('data.applications_count', 12)
            ->assertJsonPath('data.applications.pagination.total', 12)
            ->assertJsonPath('data.applications.pagination.last_page', 3)
            ->assertJsonCount(5, 'data.applications.items')
            ->assertJsonPath('data.applications.items.0.job_title', 'Civil Engineer')
            ->assertJsonPath('data.applications.items.0.company_name', 'Employer')
            ->assertJsonMissingPath('data.cv_path')
            ->assertJsonMissingPath('data.parsed_cv_text');
        $this->getJson($url.'?applications_page=3&applications_per_page=5')->assertOk()
            ->assertJsonPath('data.applications.pagination.current_page', 3)
            ->assertJsonCount(2, 'data.applications.items');
        $this->patchJson('/api/admin/users/'.$seeker->seeker_id, ['role' => 'seeker', 'biography' => 'Changed'])->assertUnprocessable();
        $this->assertSame('Interested in structures', $seeker->fresh()->biography);
        $this->patchJson('/api/admin/users/'.$seeker->seeker_id, ['role' => 'seeker', 'status' => 'inactive'])->assertOk()->assertJsonPath('data.is_active', false);
    }

    public function test_settings_are_persisted_and_new_accounts_receive_configured_quotas(): void
    {
        $admin = $this->admin();
        Sanctum::actingAs($admin, ['role:admin']);
        $this->putJson('/api/admin/settings', [
            'support_email' => 'help@example.com', 'default_seeker_ai_uses' => 4,
            'default_company_ai_uses' => 2, 'company_verification_mode' => 'automatic',
            'maintenance_enabled' => false, 'maintenance_message_en' => null, 'maintenance_message_ar' => null,
        ])->assertOk()->assertJsonPath('data.support_email', 'help@example.com');
        $this->getJson('/api/platform-config')->assertOk()->assertJsonPath('data.support_email', 'help@example.com')->assertJsonMissingPath('data.default_seeker_ai_uses');
        $this->assertSame(4, Seeker::query()->create(['first name' => 'Test', 'last name' => 'Seeker', 'email' => 'seeker@example.com', 'hashed password' => '', 'password' => 'password123', 'headline' => '', 'biography' => '', 'resume url' => '', 'linkedIn url' => '', 'skills' => '[]', 'location' => '', 'major' => 'Engineering'])->free_ai_uses_remaining);
        $company = $this->company('Example');
        $this->assertSame(2, $company->free_ai_uses_remaining);
        app(CompanyService::class)->requestVerification($company);
        $this->assertSame('verified', $company->fresh()->verification_status);
    }

    public function test_maintenance_blocks_members_but_allows_admin_and_public_config(): void
    {
        $admin = $this->admin();
        PlatformSetting::query()->findOrFail(1)->update(['maintenance_enabled' => true, 'maintenance_message_en' => 'Back soon']);
        $this->getJson('/api/jobs')->assertStatus(503)->assertJsonPath('code', 'MAINTENANCE_MODE');
        $this->getJson('/api/platform-config')->assertOk()->assertJsonPath('data.maintenance_enabled', true);
        Sanctum::actingAs($admin, ['role:admin']);
        $this->getJson('/api/admin/settings')->assertOk();
    }

    public function test_admin_cannot_disable_self_or_last_active_admin(): void
    {
        $admin = $this->admin();
        Sanctum::actingAs($admin, ['role:admin']);
        $this->patchJson('/api/admin/users/'.$admin->admin_id, ['role' => 'admin', 'status' => 'inactive'])->assertUnprocessable();
        $this->deleteJson('/api/admin/users/admin/'.$admin->admin_id)->assertUnprocessable();
        $this->assertTrue($admin->fresh()->is_active);

        $other = $this->admin('Other');
        $other->update(['is_active' => false]);
        $this->expectException(ValidationException::class);
        app(AdminService::class)->updateAccount($admin, ['is_active' => false], $other);
    }

    public function test_sql_filters_and_detail_payloads_work_across_pages(): void
    {
        Sanctum::actingAs($this->admin(), ['role:admin']);
        $this->company('Alpha');
        $target = $this->company('Target');
        $this->getJson('/api/admin/users?role=company&search=Target&per_page=1')->assertOk()->assertJsonPath('data.pagination.total', 1)->assertJsonPath('data.items.0.name', 'Target');
        $this->getJson('/api/admin/users/company/'.$target->company_id)->assertOk()->assertJsonPath('data.website', 'https://example.com')->assertJsonPath('data.description', 'Original description')->assertJsonMissingPath('data.password');
        $post = JobPost::query()->create(['company_id' => $target->company_id, 'title' => 'Analyst', 'content' => 'Data', 'status' => 'active']);
        $this->getJson('/api/admin/job-posts?search=Target&per_page=1')->assertOk()->assertJsonPath('data.items.0.id', $post->post_id)->assertJsonPath('data.pagination.total', 1);
        $daily = $this->getJson('/api/admin/stats')->assertOk()->json('data.activity_daily');
        $this->assertCount(7, $daily);
        $this->assertSame(2, $daily[6]['companies']);
        $this->assertSame(1, $daily[6]['jobs']);
    }

    public function test_subscription_list_excludes_expired_accounts(): void
    {
        Sanctum::actingAs($this->admin(), ['role:admin']);
        $active = $this->company('Active');
        $active->update(['plan' => 'pro', 'plan_expires_at' => now()->addMonth()]);
        $expired = $this->company('Expired');
        $expired->update(['plan' => 'pro', 'plan_expires_at' => now()->subDay()]);
        $this->getJson('/api/admin/subscriptions?role=company')->assertOk()->assertJsonPath('data.pagination.total', 1)->assertJsonPath('data.items.0.name', 'Active');
    }

    public function test_overview_groups_operational_counts_and_paid_revenue_by_currency(): void
    {
        $company = $this->company('Pending');
        $company->update(['verification_status' => 'pending']);
        $this->company('Unverified');
        $category = Category::query()->create(['category_name' => 'Engineering']);
        $job = Job::query()->create(['company_id' => $company->company_id, 'category_id' => $category->category_id, 'title' => 'Engineer', 'description' => 'Test position', 'location' => 'Amman', 'job_type' => 'Full-time', 'required_skills' => '[]']);
        $seeker = Seeker::query()->create(['first name' => 'Test', 'last name' => 'Seeker', 'email' => 'overview@example.com', 'hashed password' => '', 'password' => 'password123', 'headline' => '', 'biography' => '', 'resume url' => '', 'linkedIn url' => '', 'skills' => '[]', 'location' => '', 'major' => 'Engineering']);
        foreach (['Applied', 'Pending', 'Reviewed', 'Shortlisted', 'Interview Scheduled', 'Interview', 'Offered', 'Accepted', 'Rejected', 'Legacy'] as $status) {
            $post = JobPost::query()->create(['company_id' => $company->company_id, 'title' => $status, 'content' => 'Test position', 'status' => 'active']);
            Application::query()->create(['seeker_id' => $seeker->seeker_id, 'job_id' => $job->job_id, 'job_post_id' => $post->post_id, 'status' => $status, 'applied_at' => now()]);
            if ($status === 'Applied') {
                MatchingJob::query()->create(['seeker_id' => $seeker->seeker_id, 'job_id' => $job->job_id, 'job_post_id' => $post->post_id, 'match_score' => 15, 'match_percentage' => 80]);
            }
        }

        $this->seed(PlansSeeder::class);
        $plan = Plan::query()->where('slug', 'company-pro')->firstOrFail();
        foreach ([
            ['stripe', 'cs_live_usd1', 'USD', 20, 'paid'],
            ['stripe', 'cs_live_usd2', 'USD', 5, 'paid'],
            ['stripe', 'cs_live_jod1', 'JOD', 10, 'paid'],
            ['stripe', 'cs_test_usd1', 'USD', 30, 'paid'],
            ['demo', null, 'USD', 40, 'paid'],
            ['stripe', null, 'USD', 60, 'paid'],
            ['stripe', 'cs_live_failed', 'USD', 50, 'failed'],
        ] as [$gateway, $session, $currency, $amount, $status]) {
            Payment::query()->create([
                'payable_type' => Company::class, 'payable_id' => $company->company_id, 'plan_id' => $plan->id,
                'gateway' => $gateway, 'gateway_session_id' => $session, 'currency' => $currency,
                'amount' => $amount, 'status' => $status,
            ]);
        }

        Sanctum::actingAs($company, ['role:company']);
        $this->getJson('/api/admin/overview')->assertForbidden();
        Sanctum::actingAs($this->admin(), ['role:admin']);
        $data = $this->getJson('/api/admin/overview')->assertOk()->json('data');
        $this->assertSame([
            'pending' => 2, 'reviewed' => 1, 'shortlisted' => 1, 'interview' => 2,
            'accepted' => 2, 'rejected' => 1, 'other' => 1,
        ], $data['applications_by_status']);
        $this->assertSame(['pending_verifications' => 1, 'failed_payments' => 1], $data['action_required']);
        $this->assertSame([
            ['currency' => 'JOD', 'amount' => '10.00', 'transactions' => 1],
            ['currency' => 'USD', 'amount' => '155.00', 'transactions' => 5],
        ], $data['revenue_breakdown']);
        $payments = $this->getJson('/api/admin/payments')->assertOk()
            ->assertJsonPath('data.totals.0.currency', 'JOD')
            ->assertJsonPath('data.totals.0.amount', '10.00')
            ->assertJsonPath('data.totals.1.currency', 'USD')
            ->assertJsonPath('data.totals.1.amount', '155.00')
            ->assertJsonPath('data.totals.1.transactions', 5)
            ->assertJsonCount(2, 'data.totals');
        $this->assertSame($data['revenue_breakdown'], $payments->json('data.totals'));
        $this->assertSame([
            ['range' => '0-19', 'count' => 0], ['range' => '20-39', 'count' => 0],
            ['range' => '40-59', 'count' => 0], ['range' => '60-79', 'count' => 0],
            ['range' => '80-100', 'count' => 1],
        ], $data['match_score_distribution']);
        $this->getJson('/api/admin/stats')->assertOk()->assertJsonPath('data.action_required', $data['action_required']);
    }
}
