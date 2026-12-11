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

    public function test_signed_jod_payment_creates_one_enrollment_and_real_revenue_totals(): void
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

        $this->sendEvent($this->event($payment, 'usd', 12500))->assertBadRequest();
        $this->sendEvent($this->event($payment, 'jod', 1250))->assertBadRequest();
        $this->assertDatabaseCount('applications', 0);

        $valid = $this->event($payment, 'jod', 12500);
        $this->sendEvent($valid)->assertOk()->assertJsonPath('data.processed', true);
        $this->sendEvent($valid)->assertOk();
        $this->assertDatabaseCount('applications', 1);
        $this->assertSame('paid', $payment->fresh()->status);
        $this->assertNotNull($payment->fresh()->application_id);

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

    public function test_checkout_sends_jod_and_three_decimal_minor_amount_to_stripe(): void
    {
        $course = $this->course($this->company(), '12.50');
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
                    'id' => 'cs_test_course_created', 'object' => 'checkout.session',
                    'url' => 'https://checkout.stripe.com/test-course',
                ]), 200, []];
            }
        };
        ApiRequestor::setHttpClient($stripe);
        try {
            $this->postJson('/api/seeker/courses/'.$course->post_id.'/checkout')
                ->assertCreated()->assertJsonPath('data.currency', 'JOD')
                ->assertJsonPath('data.gross_amount', '12.500');
            $this->assertSame('jod', $stripe->params['line_items'][0]['price_data']['currency']);
            $this->assertSame(12500, $stripe->params['line_items'][0]['price_data']['unit_amount']);
            $this->assertSame('payment', $stripe->params['mode']);
        } finally {
            ApiRequestor::setHttpClient(CurlClient::instance());
        }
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

    private function event(CoursePayment $payment, string $currency, int $amount): array
    {
        $payload = json_encode([
            'id' => 'evt_course_test', 'type' => 'checkout.session.completed',
            'data' => ['object' => [
                'id' => $payment->stripe_session_id,
                'mode' => 'payment', 'status' => 'complete', 'payment_status' => 'paid',
                'currency' => $currency, 'amount_total' => $amount,
                'client_reference_id' => (string) $payment->id,
                'metadata' => ['purpose' => 'course_payment', 'course_payment_id' => (string) $payment->id],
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
