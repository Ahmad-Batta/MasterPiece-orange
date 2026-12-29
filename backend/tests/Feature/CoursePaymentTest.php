<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Company;
use App\Models\CoursePayment;
use App\Models\FeaturedPromotion;
use App\Models\JobPost;
use App\Models\Seeker;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Stripe\ApiRequestor;
use Stripe\HttpClient\ClientInterface;
use Stripe\HttpClient\CurlClient;
use Tests\TestCase;

class CoursePaymentTest extends TestCase
{
    use RefreshDatabase;

    public function test_paid_course_requires_payment_and_checkout_requires_stripe_test_configuration(): void
    {
        $company = $this->company();
        $course = $this->course($company, '12.500');
        $student = $this->student();
        Sanctum::actingAs($student, ['role:seeker']);

        $this->postJson('/api/jobs/'.$course->post_id.'/apply')->assertStatus(402);
        $this->assertDatabaseCount('applications', 0);

        config(['services.stripe.secret' => '']);
        $this->postJson('/api/seeker/courses/'.$course->post_id.'/checkout')->assertStatus(502);
        $this->assertDatabaseCount('course_payments', 0);

        $free = $this->course($company, '0');
        $this->postJson('/api/jobs/'.$free->post_id.'/apply')->assertCreated();
    }

    public function test_signed_usd_course_payment_keeps_jod_revenue_and_creates_one_enrollment(): void
    {
        $company = $this->company();
        $course = $this->course($company, '12.50');
        $student = $this->student();
        $payment = CoursePayment::create([
            'seeker_id' => $student->seeker_id,
            'job_post_id' => $course->post_id,
            'company_id' => $company->company_id,
            'gross_amount' => '12.500',
            'platform_share' => '2.500',
            'company_share' => '10.000',
            'currency' => 'JOD',
            'stripe_session_id' => 'cs_test_course',
            'status' => 'pending',
        ]);
        config(['services.stripe.webhook_secret' => 'whsec_course_test']);

        $this->sendEvent($this->event($payment, 'jod', 1763))->assertBadRequest();
        $this->sendEvent($this->event($payment, 'usd', 12500))->assertBadRequest();
        $this->sendEvent($this->event($payment, 'usd', 1763, 'wrong'))->assertBadRequest();
        $this->assertDatabaseCount('applications', 0);
        $this->assertSame(0, $student->notifications()->count());
        $this->assertSame(0, $company->notifications()->count());

        // This session was opened at 12.50 JOD. Repricing must not change its signed amount.
        $course->update(['course_fee_amount' => 18]);
        $valid = $this->event($payment, 'usd', 1763);
        $this->sendEvent($valid)->assertOk()->assertJsonPath('data.processed', true);
        $this->sendEvent($valid)->assertOk();
        $this->assertDatabaseCount('applications', 1);
        $this->assertSame(1, $student->notifications()->where('type', 'course_enrolled_student')->count());
        $this->assertSame(1, $company->notifications()->where('type', 'course_enrolled_provider')->count());
        $this->assertSame('paid', $payment->fresh()->status);
        $this->assertNotNull($payment->fresh()->application_id);
        $this->assertSame('12.500', $payment->fresh()->gross_amount);

        FeaturedPromotion::create([
            'company_id' => $company->company_id, 'post_ids' => [$course->post_id],
            'amount' => '10.000', 'currency' => 'JOD', 'status' => 'paid', 'paid_at' => now(),
        ]);
        FeaturedPromotion::create([
            'company_id' => $company->company_id, 'post_ids' => [$course->post_id],
            'amount' => '10.000', 'currency' => 'JOD', 'status' => 'pending',
        ]);

        Sanctum::actingAs($student, ['role:seeker']);
        $this->getJson('/api/seeker/courses/'.$course->post_id.'/payment')
            ->assertOk()->assertJsonPath('data.status', 'paid');
        $this->postJson('/api/jobs/'.$course->post_id.'/apply')->assertStatus(409);

        Sanctum::actingAs($company, ['role:company']);
        $this->getJson('/api/company/stats')->assertOk()
            ->assertJsonPath('data.course_revenue.gross_amount', '12.500')
            ->assertJsonPath('data.course_revenue.platform_share', '2.500')
            ->assertJsonPath('data.course_revenue.company_share', '10.000')
            ->assertJsonPath('data.course_revenue.paid_enrollments', 1)
            ->assertJsonPath('data.featured_promotion_spend.amount', '10.000')
            ->assertJsonPath('data.featured_promotion_spend.purchases', 1);

        Sanctum::actingAs($this->company(), ['role:company']);
        $this->getJson('/api/company/stats')->assertOk()
            ->assertJsonPath('data.course_revenue.gross_amount', '0.000')
            ->assertJsonPath('data.featured_promotion_spend.amount', '0.000');

        $admin = Admin::create(['username' => 'admin', 'email' => 'admin@example.test', 'role' => 'admin']);
        Sanctum::actingAs($admin, ['role:admin']);
        $this->getJson('/api/admin/stats')->assertOk()
            ->assertJsonPath('data.course_revenue.platform_share', '2.500')
            ->assertJsonPath('data.featured_promotions.amount', '10.000')
            ->assertJsonPath('data.revenue_breakdown.0.amount', '12.500')
            ->assertJsonPath('data.revenue_sources.0.amount', '2.500')
            ->assertJsonPath('data.revenue_sources.1.amount', '10.000');
        $this->getJson('/api/admin/payments')->assertOk()
            ->assertJsonPath('data.course_revenue.gross_amount', '12.500')
            ->assertJsonPath('data.totals.0.amount', '12.500')
            ->assertJsonPath('data.totals.0.transactions', 2);
    }

    public function test_checkout_sends_usd_equivalent_and_keeps_jod_in_the_payment_record(): void
    {
        $course = $this->course($this->company(), '30.00');
        Sanctum::actingAs($this->student(), ['role:seeker']);
        config([
            'services.stripe.secret' => 'sk_test_example',
            'services.stripe.key' => 'pk_test_example',
            'services.stripe.webhook_secret' => 'whsec_example',
        ]);

        $stripe = new class implements ClientInterface {
            public array $params = [];

            public function request($method, $absUrl, $headers, $params, $hasFile, $apiMode = 'v1', $maxNetworkRetries = null)
            {
                $this->params = $params;

                return [json_encode([
                    'id' => 'cs_test_course_created'.$params['metadata']['course_payment_id'], 'object' => 'checkout.session',
                    'url' => 'https://checkout.stripe.com/test-course',
                ]), 200, []];
            }
        };
        ApiRequestor::setHttpClient($stripe);
        try {
            $this->postJson('/api/seeker/courses/'.$course->post_id.'/checkout')
                ->assertCreated()->assertJsonPath('data.currency', 'JOD')
                ->assertJsonPath('data.gross_amount', '30.000');
            $this->assertSame('usd', $stripe->params['line_items'][0]['price_data']['currency']);
            $this->assertSame(['card'], $stripe->params['allowed_payment_method_types']);
            $this->assertArrayNotHasKey('payment_method_types', $stripe->params);
            $this->assertSame(4230, $stripe->params['line_items'][0]['price_data']['unit_amount']);
            $this->assertSame('30.000', $stripe->params['metadata']['display_amount']);
            $this->assertSame('JOD', $stripe->params['metadata']['display_currency']);
            $this->assertSame('4230', $stripe->params['payment_intent_data']['metadata']['charged_amount_cents']);
            $this->assertSame('payment', $stripe->params['mode']);
            $this->assertDatabaseHas('course_payments', ['gross_amount' => '30.000', 'currency' => 'JOD', 'platform_share' => '6.000', 'company_share' => '24.000']);

            $course->update(['course_fee_amount' => 40]);
            $this->postJson('/api/seeker/courses/'.$course->post_id.'/checkout')
                ->assertCreated()->assertJsonPath('data.gross_amount', '30.000');
            Sanctum::actingAs($this->student(), ['role:seeker']);
            $this->postJson('/api/seeker/courses/'.$course->post_id.'/checkout')
                ->assertCreated()->assertJsonPath('data.gross_amount', '40.000');
            $this->assertSame(5640, $stripe->params['line_items'][0]['price_data']['unit_amount']);
        } finally {
            ApiRequestor::setHttpClient(CurlClient::instance());
        }
    }

    public function test_return_verifies_usd_and_jod_metadata_before_enrollment(): void
    {
        $course = $this->course($this->company(), '30.00');
        $student = $this->student();
        $payment = CoursePayment::create([
            'seeker_id' => $student->seeker_id,
            'job_post_id' => $course->post_id,
            'company_id' => $course->company_id,
            'gross_amount' => '30.000',
            'platform_share' => '6.000',
            'company_share' => '24.000',
            'currency' => 'JOD',
            'stripe_session_id' => 'cs_test_course_return',
            'status' => 'pending',
        ]);
        Sanctum::actingAs($student, ['role:seeker']);
        config(['services.stripe.secret' => 'sk_test_example']);

        $stripe = new class($payment) implements ClientInterface {
            public string $currency = 'jod';

            public function __construct(private CoursePayment $payment) {}

            public function request($method, $absUrl, $headers, $params, $hasFile, $apiMode = 'v1', $maxNetworkRetries = null)
            {
                return [json_encode([
                    'id' => $this->payment->stripe_session_id,
                    'object' => 'checkout.session',
                    'mode' => 'payment', 'status' => 'complete', 'payment_status' => 'paid',
                    'currency' => $this->currency, 'amount_total' => 4230,
                    'client_reference_id' => (string) $this->payment->id,
                    'metadata' => [
                        'purpose' => 'course_payment',
                        'course_payment_id' => (string) $this->payment->id,
                        'display_amount' => '30.000', 'display_currency' => 'JOD',
                        'charged_amount_cents' => '4230', 'charged_currency' => 'USD',
                    ],
                ]), 200, []];
            }
        };
        ApiRequestor::setHttpClient($stripe);
        try {
            $url = '/api/seeker/courses/'.$course->post_id.'/payment?session_id=cs_test_course_return';
            $this->getJson($url)->assertOk()->assertJsonPath('data.status', 'pending');
            $this->assertDatabaseCount('applications', 0);

            $stripe->currency = 'usd';
            $this->getJson($url)->assertOk()->assertJsonPath('data.status', 'paid');
            $this->assertDatabaseCount('applications', 1);
        } finally {
            ApiRequestor::setHttpClient(CurlClient::instance());
        }
    }

    public function test_paid_price_edits_protect_enrollments_and_keep_the_first_student_payment(): void
    {
        $company = $this->company();
        $company->update(['courses_commission_agreed_at' => now()]);
        $post = $this->course($company, '10.00');
        $post->update(['target_major_codes' => ['CS'], 'target_career_path_slugs' => ['fullstack']]);
        $student = $this->student();
        $payment = CoursePayment::create([
            'seeker_id' => $student->getKey(), 'job_post_id' => $post->post_id,
            'company_id' => $company->getKey(), 'gross_amount' => 10, 'platform_share' => 2,
            'company_share' => 8, 'status' => 'pending', 'stripe_session_id' => 'cs_test_course',
        ]);
        $url = '/api/company/jobs/'.$post->post_id;
        Sanctum::actingAs($company, ['role:company']);
        $this->patchJson($url, ['course_fee_amount' => 0])->assertUnprocessable()->assertJsonValidationErrors('course_fee_amount');
        $this->patchJson($url, ['course_fee_amount' => 12])->assertOk();
        $this->assertSame('10.000', $payment->fresh()->gross_amount);

        config(['services.stripe.webhook_secret' => 'whsec_course_test']);
        $this->sendEvent($this->event($payment, 'usd', 1410))->assertOk();
        $this->patchJson($url, ['course_fee_amount' => 0])->assertUnprocessable()->assertJsonValidationErrors('course_fee_amount');
        $this->patchJson($url, ['course_fee_amount' => 15])->assertOk();
        $this->assertSame('15.00', $post->fresh()->course_fee_amount);
        $this->assertSame('10.000', $payment->fresh()->gross_amount);
        $this->assertSame('2.000', $payment->fresh()->platform_share);
        $this->assertSame('8.000', $payment->fresh()->company_share);

        Sanctum::actingAs($student, ['role:seeker']);
        $review = '/api/seeker/courses/'.$post->post_id.'/review';
        $this->getJson($review)->assertOk()->assertJsonPath('data.eligible', true);
        $this->postJson($review, ['rating' => 5])->assertCreated();
        Sanctum::actingAs($company, ['role:company']);
        $this->patchJson($url, ['status' => 'closed'])->assertOk();
        $this->getJson('/api/company/analytics?period=all')->assertOk()
            ->assertJsonPath('data.total', 1)->assertJsonPath('data.reviews_count', 1)
            ->assertJsonPath('data.average_rating', 5);
        Sanctum::actingAs($this->student(), ['role:seeker']);
        $this->postJson('/api/seeker/courses/'.$post->post_id.'/checkout')->assertUnprocessable();
        $this->assertDatabaseCount('course_payments', 1);
    }

    private function company(): Company
    {
        return Company::create([
            'company_name' => 'Course provider', 'industry' => 'IT', 'description' => '',
            'location' => 'Amman', 'email' => uniqid().'@example.test',
            'provider_type' => 'course_provider', 'verification_status' => 'verified', 'is_active' => true,
        ]);
    }

    private function student(): Seeker
    {
        return Seeker::create([
            'first name' => 'Student', 'last name' => 'Example',
            'email' => uniqid().'@example.test', 'hashed password' => 'test-hash',
            'headline' => '', 'biography' => '', 'resume url' => '',
            'linkedIn url' => '', 'skills' => '', 'location' => 'Amman',
            'major' => 'IT', 'is_active' => true,
        ]);
    }

    private function course(Company $company, string $fee): JobPost
    {
        return JobPost::create([
            'company_id' => $company->company_id,
            'title' => 'Web course', 'content' => 'Practical lessons',
            'post_type' => 'course', 'status' => 'active',
            'course_fee_amount' => $fee, 'course_fee_currency' => 'JOD',
        ]);
    }

    private function event(CoursePayment $payment, string $currency, int $amount, ?string $displayCurrency = null): array
    {
        $payload = json_encode([
            'id' => 'evt_course_test', 'type' => 'checkout.session.completed',
            'data' => ['object' => [
                'id' => $payment->stripe_session_id,
                'mode' => 'payment', 'status' => 'complete', 'payment_status' => 'paid',
                'currency' => $currency, 'amount_total' => $amount,
                'client_reference_id' => (string) $payment->id,
                'metadata' => [
                    'purpose' => 'course_payment', 'course_payment_id' => (string) $payment->id,
                    'display_amount' => $payment->gross_amount,
                    'display_currency' => $displayCurrency ?? 'JOD',
                    'charged_amount_cents' => (string) $amount, 'charged_currency' => 'USD',
                ],
            ]],
        ]);
        $time = time();
        $signature = hash_hmac('sha256', $time.'.'.$payload, 'whsec_course_test');

        return ['payload' => $payload, 'signature' => 't='.$time.',v1='.$signature];
    }

    private function sendEvent(array $event): \Illuminate\Testing\TestResponse
    {
        return $this->call('POST', '/api/payments/webhook', [], [], [], [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_Stripe-Signature' => $event['signature'],
        ], $event['payload']);
    }
}
