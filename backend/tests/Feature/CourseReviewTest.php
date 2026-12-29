<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Application;
use App\Models\Company;
use App\Models\CoursePayment;
use App\Models\CourseReview;
use App\Models\JobPost;
use App\Models\Seeker;
use App\Services\AdminService;
use App\Services\JobService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CourseReviewTest extends TestCase
{
    private Company $provider;
    private JobPost $post;
    private Seeker $student;
    private string $url;
    private string $listing;

    protected function setUp(): void
    {
        parent::setUp();
        if (DB::getDriverName() !== 'sqlite' || config('database.connections.sqlite.database') !== ':memory:') {
            throw new \RuntimeException('Course review tests require in-memory SQLite.');
        }
        $this->artisan('migrate', ['--force' => true])->assertSuccessful();
        $this->provider = Company::create([
            'company_name' => 'Provider', 'industry' => 'IT', 'description' => '',
            'location' => 'Amman', 'email' => 'provider@example.test',
            'provider_type' => 'course_provider', 'verification_status' => 'verified', 'is_active' => true,
        ]);
        $this->post = JobPost::create([
            'company_id' => $this->provider->getKey(), 'title' => 'Web course', 'content' => 'Lessons',
            'post_type' => 'course', 'status' => 'active', 'course_fee_amount' => 0, 'course_fee_currency' => 'JOD',
        ]);
        $this->student = $this->student();
        $this->url = '/api/seeker/courses/'.$this->post->getKey().'/review';
        $this->listing = '/api/opportunities/'.$this->post->getKey().'/reviews';
        Sanctum::actingAs($this->student);
    }

    private function student(): Seeker
    {
        return Seeker::create([
            'first name' => 'Student', 'last name' => 'Example', 'email' => uniqid().'@example.test',
            'hashed password' => 'test-hash', 'headline' => '', 'biography' => '', 'resume url' => '',
            'linkedIn url' => '', 'skills' => '', 'location' => 'Amman', 'major' => 'IT', 'is_active' => true,
        ]);
    }

    private function enroll(): void
    {
        $this->postJson('/api/jobs/'.$this->post->getKey().'/apply')->assertCreated();
    }

    private function admin(): void
    {
        Sanctum::actingAs(Admin::firstOrCreate([
            'username' => 'admin', 'email' => 'admin@example.test', 'role' => 'admin', 'is_active' => true,
        ]));
    }

    public function test_new_reviews_publish_the_full_name_and_secure_avatar_by_default(): void
    {
        Storage::fake('public');
        $path = 'seeker-images/'.$this->student->getKey().'/example.png';
        Storage::disk('public')->put($path, base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='));
        $this->student->update(['image_path' => $path, 'is_active' => true]);
        $this->enroll();
        foreach ([false, 0, '0', 'yes', null] as $invalid) {
            $this->postJson($this->url, ['rating' => 5, 'share_profile' => $invalid])
                ->assertUnprocessable()->assertJsonValidationErrors('share_profile');
        }
        $this->assertDatabaseCount('course_reviews', 0);
        $this->assertFalse($this->provider->notifications()->where('type', 'course_review_created')->exists());

        $this->postJson($this->url, ['rating' => 5])->assertCreated();
        $owner = $this->getJson($this->url)->assertJsonPath('data.review.share_profile', true);
        $this->assertNotEmpty($owner->json('data.review.created_at'));
        $list = $this->getJson($this->listing)->assertJsonPath('data.items.0.reviewer', 'Student Example')
            ->assertJsonMissingPath('data.items.0.image_path')->assertJsonMissingPath('data.items.0.seeker_id');
        $url = $list->json('data.items.0.reviewer_image_url');
        $this->assertStringNotContainsString('seeker-images', $url);
        $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->get($url.'x')->assertForbidden();
        $this->putJson($this->url, ['rating' => 4, 'share_profile' => false])->assertUnprocessable();
        $this->putJson($this->url, ['rating' => 4])->assertOk();
        $this->getJson($this->listing)->assertJsonPath('data.items.0.reviewer', 'Student Example');
        $this->get($url)->assertOk();
    }

    public function test_previous_reviews_require_explicit_approval_from_their_authors(): void
    {
        $this->enroll();
        $this->student->update(['image_path' => 'seeker-images/'.$this->student->getKey().'/photo.png']);
        $review = CourseReview::create([
            'job_post_id' => $this->post->getKey(), 'seeker_id' => $this->student->getKey(),
            'rating' => 3, 'comment' => 'Original comment', 'share_profile' => false,
        ]);
        $this->putJson($this->url, ['rating' => 4, 'comment' => 'Updated'])->assertOk();
        $this->getJson($this->url)->assertJsonPath('data.review.share_profile', false);
        $this->getJson($this->listing)->assertJsonPath('data.items.0.rating', 4)
            ->assertJsonPath('data.items.0.reviewer', '')
            ->assertJsonPath('data.items.0.reviewer_image_url', null);

        Sanctum::actingAs($this->provider);
        $this->getJson('/api/company/jobs/'.$this->post->getKey().'/reviews')
            ->assertJsonPath('data.items.0.reviewer', '')->assertJsonPath('data.items.0.reviewer_image_url', null);
        $this->admin();
        $this->getJson('/api/admin/course-reviews')->assertJsonPath('data.items.0.reviewer', '')
            ->assertJsonPath('data.items.0.reviewer_image_url', null);
        Sanctum::actingAs($this->student());
        $this->putJson($this->url, ['rating' => 4, 'share_profile' => true])->assertNotFound();
        $this->assertFalse($review->fresh()->share_profile);

        Sanctum::actingAs($this->student);
        $this->putJson($this->url, ['rating' => 4, 'comment' => 'Updated', 'share_profile' => true])->assertOk();
        $this->getJson($this->listing)->assertJsonPath('data.items.0.reviewer', 'Student Example')
            ->assertJsonPath('data.items.0.comment', 'Updated');
        $this->assertFalse($this->provider->notifications()->where('type', 'course_review_created')->exists());
    }

    public function test_photo_access_checks_moderation_course_visibility_expiry_and_file_ownership(): void
    {
        Storage::fake('public');
        $this->student->update(['image_path' => 'seeker-images/other/photo.png', 'is_active' => true]);
        $this->enroll();
        $this->postJson($this->url, ['rating' => 4])->assertCreated();
        $this->getJson($this->listing)->assertJsonPath('data.items.0.reviewer_image_url', null);
        $path = 'seeker-images/'.$this->student->getKey().'/photo.png';
        Storage::disk('public')->put($path, 'mock');
        $this->student->update(['image_path' => $path]);
        $url = $this->getJson($this->listing)->json('data.items.0.reviewer_image_url');
        $this->assertNotEmpty($url);
        $this->admin();
        $review = CourseReview::firstOrFail();
        $this->patchJson('/api/admin/course-reviews/'.$review->id, ['is_visible' => false])->assertOk();
        $this->get($url)->assertNotFound();
        $this->getJson('/api/admin/course-reviews')->assertJsonPath('data.items.0.reviewer_image_url', null)
            ->assertJsonPath('data.items.0.verified_enrollment', true);
        $this->patchJson('/api/admin/course-reviews/'.$review->id, ['is_visible' => true])->assertOk();
        $this->post->update(['status' => 'closed']);
        $this->get($url)->assertNotFound();
        $this->post->update(['status' => 'active']);
        Application::firstOrFail()->update(['status' => 'Rejected']);
        $this->get($url)->assertNotFound();
        $this->getJson('/api/admin/course-reviews')->assertJsonPath('data.items.0.verified_enrollment', false);
        $this->travel(16)->minutes();
        $this->get($url)->assertForbidden();
    }

    public function test_public_names_exclude_contact_details_and_missing_photos_use_initials(): void
    {
        $this->student->update(['first name' => 'name@example.test', 'last name' => 'Example']);
        $this->enroll();
        $this->postJson($this->url, ['rating' => 4])->assertCreated();
        $this->getJson($this->listing)->assertJsonPath('data.items.0.reviewer', '')
            ->assertJsonPath('data.items.0.reviewer_image_url', null);
        $this->student->update(['first name' => 'ليلى', 'last name' => '0791234567']);
        $this->getJson($this->listing)->assertJsonPath('data.items.0.reviewer', '');
        $this->student->update(['last name' => 'خالد']);
        $this->getJson($this->listing)->assertJsonPath('data.items.0.reviewer', 'ليلى خالد')
            ->assertJsonPath('data.items.0.reviewer_image_url', null);
    }

    public function test_only_confirmed_course_students_can_write_one_valid_review(): void
    {
        $this->getJson($this->url)->assertOk()->assertJsonPath('data.eligible', false);
        $this->postJson($this->url, ['rating' => 4])->assertForbidden();
        $this->enroll();
        $this->getJson($this->url)->assertJsonPath('data.eligible', true);
        foreach ([0, 6, 1.5, true, null] as $rating) {
            $this->postJson($this->url, ['rating' => $rating])->assertUnprocessable();
        }
        $this->postJson($this->url, ['rating' => 3, 'comment' => str_repeat('س', 1001)])->assertUnprocessable();
        $this->postJson($this->url, ['rating' => 4, 'comment' => '<b>test</b>'])->assertCreated();
        $this->postJson($this->url, ['rating' => 4])->assertConflict();
        $this->getJson($this->listing)->assertOk()->assertJsonPath('data.average_rating', 4)
            ->assertJsonPath('data.distribution.4', 1)->assertJsonPath('data.items.0.reviewer', 'Student Example')
            ->assertJsonMissingPath('data.items.0.seeker_id')->assertJsonMissingPath('data.items.0.email')
            ->assertJsonPath('data.items.0.comment', '<b>test</b>');
        $this->getJson('/api/opportunities')->assertOk()->assertJsonPath('data.items.0.reviews_count', 1);
        $this->putJson($this->url, ['rating' => 2])->assertOk();
        $this->assertSame(1, $this->provider->notifications()->where('type', 'course_review_created')->count());

        Sanctum::actingAs($this->student());
        $this->putJson($this->url, ['rating' => 1])->assertNotFound();
        $this->deleteJson($this->url)->assertNotFound();
        $this->getJson($this->url)->assertJsonPath('data.review', null);
        Sanctum::actingAs($this->student);
        $this->deleteJson($this->url)->assertOk();
        $this->getJson($this->listing)->assertJsonPath('data.reviews_count', 0)->assertJsonPath('data.average_rating', null);
    }

    public function test_free_enrollment_survives_closure_and_prevents_conversion_even_while_closed(): void
    {
        $this->provider->update(['courses_commission_agreed_at' => now()]);
        $this->post->update(['target_major_codes' => ['CS'], 'target_career_path_slugs' => ['fullstack']]);
        $this->enroll();
        $this->postJson($this->url, ['rating' => 5])->assertCreated();
        $id = $this->post->getKey();
        $url = '/api/company/jobs/'.$id;
        Sanctum::actingAs($this->provider, ['role:company']);
        $this->withHeader('Accept-Language', 'ar')->patchJson($url, ['course_fee_amount' => 10])
            ->assertUnprocessable()->assertJsonValidationErrors('course_fee_amount')
            ->assertJsonPath('errors.course_fee_amount.0', 'توجد تسجيلات أو دفعات لهذه الدورة. لا يمكن تحويلها بين مجانية ومدفوعة.');
        $this->patchJson($url, ['status' => 'closed'])->assertOk();
        $this->patchJson($url, ['course_fee_amount' => 10])->assertUnprocessable();
        $this->getJson($url.'/reviews')->assertOk()->assertJsonPath('data.average_rating', 5);
        $this->getJson('/api/company/analytics?period=all')->assertOk()
            ->assertJsonPath('data.total', 1)->assertJsonPath('data.reviews_count', 1);

        Sanctum::actingAs($this->student, ['role:seeker']);
        $this->getJson($this->url)->assertOk()->assertJsonPath('data.eligible', true)->assertJsonPath('data.review.rating', 5);
        Sanctum::actingAs($this->student(), ['role:seeker']);
        $this->getJson($this->url)->assertNotFound();
        $this->postJson('/api/jobs/'.$id.'/apply')->assertNotFound();
        $this->getJson($this->listing)->assertNotFound();
        $this->assertDatabaseCount('applications', 1);
        Sanctum::actingAs($this->provider, ['role:company']);
        $this->patchJson($url, ['status' => 'active'])->assertOk();
        Sanctum::actingAs($this->student, ['role:seeker']);
        $this->getJson($this->url)->assertOk()->assertJsonPath('data.eligible', true);
        $this->getJson($this->listing)->assertJsonPath('data.reviews_count', 1);
    }

    public function test_free_and_paid_switches_are_allowed_before_anyone_enrolls(): void
    {
        $this->post->update(['target_major_codes' => ['CS'], 'target_career_path_slugs' => ['fullstack']]);
        Sanctum::actingAs($this->provider, ['role:company']);
        $url = '/api/company/jobs/'.$this->post->getKey();
        $this->patchJson($url, ['course_fee_amount' => 9])->assertOk();
        $this->patchJson($url, ['course_fee_amount' => 0])->assertOk();
        $this->assertDatabaseCount('applications', 0);
        $this->assertDatabaseCount('course_payments', 0);
    }

    public function test_course_enrollment_cannot_be_managed_as_a_training_application(): void
    {
        $this->enroll();
        $application = Application::firstOrFail();
        $url = '/api/company/applications/'.$application->getKey().'/status';
        $this->getJson('/api/seeker/applications')->assertOk()
            ->assertJsonPath('data.summary.total', 1)->assertJsonPath('data.summary.review', 0);
        $companyUrl = '/api/company/applications/'.$application->getKey();
        Sanctum::actingAs($this->provider, ['role:company']);
        $this->getJson($companyUrl)->assertOk()->assertJsonPath('data.job.provider_type', 'course_provider');
        foreach (['Shortlisted', 'Interview Scheduled', 'Offered', 'Rejected', 'Applied'] as $status) {
            $this->patchJson($url, [
                'status' => $status,
                'interview_date' => now()->addDay()->toDateTimeString(),
                'interview_link' => 'https://example.test/meeting',
                'company_notes' => 'Training decision',
            ])->assertUnprocessable()->assertJsonValidationErrors('status');
        }
        $this->assertSame('Applied', $application->fresh()->status);
        $this->assertNull($application->fresh()->interview_date);
        $this->assertNull($application->fresh()->company_notes);
        $this->assertSame(1, $this->student->notifications()->count());
        Sanctum::actingAs($this->student, ['role:seeker']);
        $this->postJson($this->url, ['rating' => 4])->assertCreated();
    }

    public function test_paid_enrollment_requires_a_matching_confirmed_payment(): void
    {
        $this->enroll();
        $this->post->update(['course_fee_amount' => 5]);
        $this->postJson($this->url, ['rating' => 3])->assertForbidden();
        $payment = CoursePayment::create([
            'seeker_id' => $this->student->getKey(), 'job_post_id' => $this->post->getKey(),
            'company_id' => $this->provider->getKey(), 'gross_amount' => 5, 'platform_share' => 1,
            'company_share' => 4, 'status' => 'pending', 'application_id' => Application::first()->getKey(),
        ]);
        $this->postJson($this->url, ['rating' => 3])->assertForbidden();
        $payment->update(['status' => 'paid', 'paid_at' => now(), 'application_id' => null]);
        $this->postJson($this->url, ['rating' => 3])->assertForbidden();
        $payment->update(['application_id' => Application::first()->getKey()]);
        $this->postJson($this->url, ['rating' => 3])->assertCreated();
        $this->getJson($this->listing)->assertJsonPath('data.reviews_count', 1);
        Application::first()->update(['status' => 'Rejected']);
        $this->getJson($this->listing)->assertJsonPath('data.reviews_count', 0);
        $this->putJson($this->url, ['rating' => 1])->assertForbidden();
    }

    public function test_moderation_and_editing_keep_private_reviews_out_of_every_summary(): void
    {
        $this->enroll();
        $this->postJson($this->url, ['rating' => 5])->assertCreated();
        $moderate = '/api/admin/course-reviews/'.CourseReview::first()->id;
        $this->patchJson($moderate, ['is_visible' => false])->assertForbidden();
        $this->admin();
        $this->patchJson($moderate, ['is_visible' => false, 'rating' => 1])->assertOk();
        Sanctum::actingAs($this->student);
        $this->getJson($this->url)->assertJsonPath('data.review.rating', 5);
        $this->putJson($this->url, ['rating' => 4, 'is_visible' => true])->assertOk();
        $this->getJson($this->url)->assertJsonPath('data.review.is_visible', false);
        $this->getJson($this->listing)->assertJsonCount(0, 'data.items')->assertJsonPath('data.average_rating', null);
        $this->getJson('/api/opportunities/'.$this->post->getKey())->assertJsonPath('data.reviews_count', 0);
        $this->admin();
        $this->patchJson($moderate, ['is_visible' => true])->assertOk();
        $this->getJson($this->listing)->assertJsonPath('data.average_rating', 4);
        $this->assertSame(1, $this->provider->notifications()->where('type', 'course_review_created')->count());
    }

    public function test_company_access_notifications_and_existing_close_rules(): void
    {
        $this->enroll();
        $this->postJson($this->url, ['rating' => 5])->assertCreated();
        $companyUrl = '/api/company/jobs/'.$this->post->getKey().'/reviews';
        $other = $this->provider->replicate();
        $other->email = 'other@example.test';
        $other->save();
        Sanctum::actingAs($other);
        $this->getJson($companyUrl)->assertNotFound();
        $other->update(['provider_type' => 'internship_provider']);
        $this->getJson($companyUrl)->assertForbidden();
        Sanctum::actingAs($this->provider);
        $this->getJson($companyUrl)->assertOk()->assertJsonPath('data.reviews_count', 1);
        $this->getJson('/api/company/jobs')->assertOk()->assertJsonPath('data.items.0.average_rating', 5);
        $notifications = $this->getJson('/api/notifications')->assertOk()->json('data.items');
        $alert = collect($notifications)->firstWhere('type', 'course_review_created');
        $this->assertTrue($alert['target_available']);
        $this->assertEquals([
            'opportunity_id' => $this->post->getKey(),
            'opportunity_title' => $this->post->title,
        ], $alert['data']);
        $this->patchJson('/api/admin/course-reviews/1', ['is_visible' => false])->assertForbidden();
        $this->postJson($this->url, ['rating' => 2])->assertForbidden();
        $this->assertTrue(app(JobService::class)->deletePost($this->provider, $this->post->getKey())['closed']);
        $this->assertTrue(app(AdminService::class)->removeJobPost($this->post->getKey())['closed']);
        $this->getJson($this->listing)->assertNotFound();
        $this->getJson($companyUrl)->assertOk();
    }

    public function test_training_and_unavailable_courses_are_excluded(): void
    {
        $this->enroll();
        $this->provider->update(['verification_status' => 'pending']);
        $this->postJson($this->url, ['rating' => 4])->assertNotFound();
        $this->provider->update(['verification_status' => 'verified', 'provider_type' => 'internship_provider']);
        $this->post->update(['post_type' => 'internship']);
        $this->getJson($this->listing)->assertNotFound();
        $this->postJson($this->url, ['rating' => 4])->assertNotFound();
        $this->assertDatabaseCount('course_reviews', 0);
    }

    public function test_rating_summaries_are_batched_for_saved_and_public_courses_and_skip_training(): void
    {
        $this->enroll();
        $this->postJson($this->url, ['rating' => 4])->assertCreated();
        $this->putJson('/api/seeker/saved-opportunities/'.$this->post->getKey())->assertOk();
        $this->getJson('/api/seeker/saved-opportunities')->assertOk()
            ->assertJsonPath('data.items.0.opportunity.average_rating', 4);

        $trainingProvider = $this->provider->replicate();
        $trainingProvider->email = 'training@example.test';
        $trainingProvider->provider_type = 'internship_provider';
        $trainingProvider->save();
        $training = $this->post->replicate();
        $training->company_id = $trainingProvider->getKey();
        $training->post_type = 'internship';
        $training->save();
        $this->getJson('/api/opportunities/'.$training->getKey())->assertOk()
            ->assertJsonMissingPath('data.average_rating')->assertJsonMissingPath('data.reviews_count');

        DB::enableQueryLog();
        $this->getJson('/api/opportunities?provider_type=course_provider')->assertOk();
        $firstCount = count(DB::getQueryLog());
        for ($i = 0; $i < 5; $i++) {
            $this->post->replicate()->save();
        }
        DB::flushQueryLog();
        $this->getJson('/api/opportunities?provider_type=course_provider')->assertOk()->assertJsonCount(6, 'data.items');
        $this->assertLessThanOrEqual($firstCount, count(DB::getQueryLog()));
    }

    public function test_search_filters_distribution_and_pagination(): void
    {
        for ($i = 0; $i < 11; $i++) {
            Sanctum::actingAs($this->student());
            $this->enroll();
            $this->postJson($this->url, ['rating' => $i === 0 ? 1 : 5, 'comment' => 'Lesson '.$i])->assertCreated();
        }
        $this->getJson($this->listing)->assertJsonCount(10, 'data.items')->assertJsonPath('data.items.0.comment', 'Lesson 10')
            ->assertJsonPath('data.distribution.5', 10)->assertJsonPath('data.average_rating', 4.64);
        $this->getJson($this->listing.'?page=2')->assertJsonCount(1, 'data.items');
        $this->admin();
        $url = '/api/admin/course-reviews';
        $this->getJson($url.'?search=Web&visibility=visible&rating=1&job_post_id='.$this->post->getKey())
            ->assertOk()->assertJsonCount(1, 'data.items');
        $this->getJson($url.'?visibility=hidden')->assertJsonCount(0, 'data.items');
        $this->getJson($url.'?page=2')->assertJsonCount(1, 'data.items');
    }
}
