<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\CareerPath;
use App\Models\Company;
use App\Models\CoursePayment;
use App\Models\CourseReview;
use App\Models\JobPost;
use App\Models\Major;
use App\Models\Seeker;
use App\Services\JobService;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CompanyAnalyticsTest extends TestCase
{
    private const URL = '/api/company/analytics';

    protected function setUp(): void
    {
        parent::setUp();
        if (DB::getDriverName() !== 'sqlite' || config('database.connections.sqlite.database') !== ':memory:') {
            throw new \RuntimeException('Analytics tests require in-memory SQLite.');
        }
        $this->artisan('migrate', ['--force' => true])->assertSuccessful();
        $this->travelTo(now()->setTime(12, 0));
    }

    private function provider(string $type): Company
    {
        return Company::create([
            'company_name' => 'Provider', 'industry' => 'IT', 'description' => '',
            'location' => 'Amman', 'email' => uniqid().'@example.test',
            'provider_type' => $type, 'verification_status' => 'verified', 'is_active' => true,
        ]);
    }

    private function postFor(Company $provider, string $title, int $fee = 0): JobPost
    {
        $course = $provider->provider_type === 'course_provider';

        return $provider->jobPosts()->create([
            'title' => $title, 'content' => 'Details', 'status' => 'active',
            'post_type' => $course ? 'course' : 'internship', 'course_fee_amount' => $fee,
        ]);
    }

    private function student(): Seeker
    {
        return Seeker::create([
            'first name' => 'Student', 'last name' => 'Example', 'email' => uniqid().'@example.test',
            'hashed password' => 'test-hash', 'headline' => '', 'biography' => '', 'resume url' => '',
            'linkedIn url' => '', 'skills' => '', 'location' => 'Amman', 'major' => 'IT', 'is_active' => true,
        ]);
    }

    private function applyTo(JobPost $post, Seeker $student, string $status = 'Applied', int $daysAgo = 0): Application
    {
        $job = app(JobService::class)->ensureStandardJob($post);

        return $post->applications()->create([
            'job_id' => $job->getKey(), 'seeker_id' => $student->getKey(),
            'status' => $status, 'applied_at' => today()->subDays($daysAgo),
        ]);
    }

    public function test_training_uses_owned_posts_current_statuses_and_distinct_applicants(): void
    {
        $owner = $this->provider('internship_provider');
        $other = $this->provider('internship_provider');
        $web = $this->postFor($owner, 'Web');
        $mobile = $this->postFor($owner, 'Mobile');
        $mobile->update(['status' => 'closed']);
        $student = $this->student();
        $student->update([
            'major_id' => Major::create(['code' => 'TEST', 'name_ar' => 'حوسبة', 'name_en' => 'IT'])->id,
            'target_career_path_id' => CareerPath::create(['slug' => 'test', 'name_ar' => 'ويب', 'name_en' => 'Web'])->id,
        ]);
        $this->applyTo($web, $student, 'Offered', 6);
        $this->applyTo($mobile, $student, 'Accepted');
        $this->applyTo($web, $this->student(), 'Interview Scheduled');
        $this->applyTo($web, $this->student(), 'Rejected', 7);
        $this->applyTo($this->postFor($other, 'Private'), $student);
        $legacy = $this->postFor($owner, 'Legacy');
        $legacy->update(['post_type' => 'job']);
        $this->applyTo($legacy, $student);

        Sanctum::actingAs($owner, ['role:company']);
        $this->getJson(self::URL.'?period=7&company_id='.$other->getKey())->assertOk()
            ->assertJsonPath('data.active', 1)->assertJsonPath('data.closed', 1)
            ->assertJsonPath('data.total', 3)->assertJsonPath('data.offer_rate', 66.67)
            ->assertJsonPath('data.statuses.accepted', 2)->assertJsonPath('data.statuses.interview', 1)
            ->assertJsonPath('data.majors.0.name_en', 'IT')->assertJsonPath('data.majors.0.total', 1)
            ->assertJsonPath('data.paths.0.name_ar', 'ويب')->assertJsonPath('data.paths.1.id', null)
            ->assertJsonPath('data.popular.0.title', 'Web')->assertJsonPath('data.popular.0.total', 2)
            ->assertJsonCount(7, 'data.trend')->assertJsonPath('data.trend.0.count', 1)
            ->assertJsonPath('data.trend.1.count', 0)->assertJsonPath('data.trend.6.count', 2)
            ->assertJsonMissingPath('data.average_rating');
        $this->getJson(self::URL)->assertJsonPath('data.offer_rate', 50);
        $this->getJson(self::URL.'?period=90')->assertJsonCount(90, 'data.trend');
        $this->getJson(self::URL.'?period=all')->assertJsonPath('data.total', 4);
    }

    public function test_courses_require_confirmation_and_only_rank_eligible_visible_reviews(): void
    {
        $owner = $this->provider('course_provider');
        $free = $this->postFor($owner, 'Free');
        $paid = $this->postFor($owner, 'Paid', 5);
        $foreign = $this->postFor($this->provider('course_provider'), 'Foreign');
        foreach ([$free, $free, $paid, $paid, $foreign] as $index => $course) {
            $student = $this->student();
            $application = $this->applyTo($course, $student, 'Applied', $index === 2 ? 40 : 0);
            CourseReview::create([
                'seeker_id' => $student->getKey(), 'job_post_id' => $course->getKey(),
                'rating' => [4, 2, 5, 1, 1][$index],
            ]);
            if ($index === 2) {
                CoursePayment::create([
                    'seeker_id' => $student->getKey(), 'job_post_id' => $paid->getKey(),
                    'company_id' => $owner->getKey(), 'gross_amount' => 5, 'platform_share' => 1,
                    'company_share' => 4, 'status' => 'paid', 'application_id' => $application->getKey(), 'paid_at' => now(),
                ]);
            }
        }
        $paid->update(['status' => 'closed']);
        Sanctum::actingAs($owner, ['role:company']);
        $this->getJson('/api/company/stats')->assertOk()
            ->assertJsonPath('data.total_applicants', 3);
        $this->getJson('/api/company/jobs/'.$paid->post_id.'/applicants')->assertOk()
            ->assertJsonPath('data.pagination.total', 1);
        $this->getJson('/api/company/jobs')->assertOk()
            ->assertJsonPath('data.items.0.applicants_count', 1)
            ->assertJsonPath('data.items.1.applicants_count', 2);
        $this->getJson(self::URL.'?period=7')->assertOk()
            ->assertJsonPath('data.active', 1)->assertJsonPath('data.closed', 1)
            ->assertJsonPath('data.total', 3)->assertJsonPath('data.trend.6.count', 3)
            ->assertJsonPath('data.popular.0.title', 'Free')->assertJsonPath('data.popular.0.total', 2)
            ->assertJsonPath('data.average_rating', 3.67)->assertJsonPath('data.reviews_count', 3)
            ->assertJsonPath('data.highest_rated.0.title', 'Paid')->assertJsonPath('data.highest_rated.0.reviews_count', 1)
            ->assertJsonPath('data.highest_rated.1.reviews_count', 2)->assertJsonMissingPath('data.statuses');
        CoursePayment::where('job_post_id', $paid->getKey())->update(['paid_at' => now()->subDays(10)]);
        $this->getJson(self::URL.'?period=7')->assertJsonPath('data.total', 2)
            ->assertJsonPath('data.reviews_count', 3);
        CourseReview::where('rating', 5)->update(['is_visible' => false]);
        CourseReview::where('rating', 2)->update(['created_at' => now()->subDays(8)]);
        $this->getJson(self::URL.'?period=7')->assertJsonPath('data.reviews_count', 1)
            ->assertJsonPath('data.average_rating', 4)->assertJsonCount(1, 'data.highest_rated');
        $this->getJson(self::URL.'?period=all')->assertJsonPath('data.reviews_count', 2)
            ->assertJsonPath('data.average_rating', 3);
    }

    public function test_all_time_fills_missing_months_and_uses_the_current_provider_type(): void
    {
        $this->travelTo(now()->setDate(2026, 2, 15));
        $owner = $this->provider('internship_provider');
        $post = $this->postFor($owner, 'Web');
        $this->applyTo($post, $this->student(), 'Applied', 60);
        $this->applyTo($post, $this->student());
        Sanctum::actingAs($owner, ['role:company']);
        $this->getJson(self::URL)->assertJsonPath('data.total', 1)->assertJsonPath('data.offer_rate', 0);
        $this->getJson(self::URL.'?period=all')->assertJsonPath('data.trend', [
            ['date' => '2025-12', 'count' => 1],
            ['date' => '2026-01', 'count' => 0],
            ['date' => '2026-02', 'count' => 1],
        ]);
        $post->update(['status' => 'closed']);
        $owner->update(['provider_type' => 'course_provider']);
        $this->getJson(self::URL.'?period=all')->assertJsonPath('data.total', 0)
            ->assertJsonPath('data.closed', 0)->assertJsonMissingPath('data.offer_rate');
        $owner->update(['provider_type' => null]);
        $this->getJson(self::URL)->assertJsonPath('data', ['provider_type' => null]);
    }

    public function test_empty_providers_validation_and_role_boundaries(): void
    {
        $this->getJson(self::URL)->assertUnauthorized();
        Sanctum::actingAs($this->student(), ['role:seeker']);
        $this->getJson(self::URL)->assertForbidden();
        Sanctum::actingAs($this->provider('internship_provider'), ['role:company']);
        $this->getJson(self::URL.'?period=8')->assertUnprocessable();
        $this->getJson(self::URL)->assertOk()->assertJsonPath('data.total', 0)
            ->assertJsonPath('data.offer_rate', null)->assertJsonPath('data.trend', []);
        Sanctum::actingAs($this->provider('course_provider'), ['role:company']);
        $this->getJson(self::URL)->assertOk()->assertJsonPath('data.total', 0)
            ->assertJsonPath('data.average_rating', null)->assertJsonPath('data.highest_rated', []);
    }
}
