<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Company;
use App\Models\JobPost;
use App\Models\Plan;
use App\Models\Seeker;
use Database\Seeders\PlansSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Stripe\ApiRequestor;
use Stripe\HttpClient\ClientInterface;
use Stripe\HttpClient\CurlClient;
use Tests\TestCase;

class FreemiumPaymentTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_reports_missing_stripe_key_without_creating_payment(): void
    {
        $seeker = $this->seeker();
        $this->seed(PlansSeeder::class);
        $plan = Plan::query()->where('slug', 'student-interview-30-day')->firstOrFail();
        config(['services.stripe.secret' => 'sk_test_placeholder', 'services.stripe.key' => '']);
        Sanctum::actingAs($seeker, ['role:seeker']);

        $this->postJson('/api/payments/checkout', ['plan_id' => $plan->id])
            ->assertStatus(502)
            ->assertJsonPath('errors.checkout.0', 'STRIPE_KEY_MISSING');
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_checkout_reports_missing_webhook_secret_before_accepting_payment(): void
    {
        $seeker = $this->seeker();
        $this->seed(PlansSeeder::class);
        $plan = Plan::query()->where('slug', 'student-interview-30-day')->firstOrFail();
        config(['services.stripe.secret' => 'sk_test_placeholder', 'services.stripe.key' => 'pk_test_placeholder', 'services.stripe.webhook_secret' => '']);
        Sanctum::actingAs($seeker, ['role:seeker']);

        $this->postJson('/api/payments/checkout', ['plan_id' => $plan->id])
            ->assertStatus(502)
            ->assertJsonPath('errors.checkout.0', 'STRIPE_WEBHOOK_MISSING');
        $this->assertDatabaseCount('payments', 0);
    }

    public function test_applications_do_not_use_ai_quota(): void
    {
        $seeker = $this->seeker();
        $company = $this->company();
        $company->update(['verification_status' => 'verified']);
        $firstPost = $this->jobPost($company, 'Backend Engineer');
        $secondPost = $this->jobPost($company, 'Data Engineer');
        Sanctum::actingAs($seeker, ['role:seeker']);

        $this->postJson('/api/jobs/'.$firstPost->post_id.'/apply')->assertCreated();
        $this->postJson('/api/jobs/'.$secondPost->post_id.'/apply')->assertCreated();
        $this->assertSame(1, (int) $seeker->fresh()->free_ai_uses_remaining);
        $this->assertDatabaseHas('applications', ['job_post_id' => $secondPost->post_id]);
    }

    public function test_only_student_interview_plan_is_sold_to_seekers(): void
    {
        $seeker = $this->seeker();
        $this->seed(PlansSeeder::class);
        Sanctum::actingAs($seeker, ['role:seeker']);
        config(['services.stripe.secret' => '', 'services.stripe.key' => '']);

        $legacy = Plan::query()->where('slug', 'seeker-pro')->firstOrFail();
        $this->assertFalse($legacy->is_active);
        $this->getJson('/api/plans?role=seeker')->assertOk()
            ->assertJsonCount(1, 'data.items')
            ->assertJsonPath('data.items.0.slug', 'student-interview-30-day')
            ->assertJsonPath('data.items.0.price', '5.00')
            ->assertJsonPath('data.items.0.currency', 'JOD');
        $this->postJson('/api/payments/checkout', ['plan_id' => $legacy->id])->assertNotFound();

        $plan = Plan::query()->where('slug', 'student-interview-30-day')->firstOrFail();
        $checkout = $this->postJson('/api/payments/checkout', ['plan_id' => $plan->id])
            ->assertCreated()->assertJsonPath('data.gateway', 'demo')->assertJsonPath('data.status', 'pending');
        $paymentId = $checkout->json('data.payment_id');
        $this->assertDatabaseHas('payments', ['id' => $paymentId, 'amount' => '5.00', 'currency' => 'JOD']);
        $this->getJson($checkout->json('data.checkout_url'))->assertOk()->assertJsonPath('data.payment_id', $paymentId);

        $this->postJson('/api/payments/demo-confirm/'.$paymentId)
            ->assertOk()->assertJsonPath('data.status', 'paid')
            ->assertJsonPath('data.interview_prep.access_active', true);
        $this->getJson('/api/payments/history')->assertOk()->assertJsonPath('data.items.0.status', 'paid');
    }

    public function test_returned_paid_stripe_session_activates_interview_access_without_webhook(): void
    {
        $seeker = $this->seeker();
        $this->seed(PlansSeeder::class);
        $plan = Plan::query()->where('slug', 'student-interview-30-day')->firstOrFail();
        $payment = $seeker->payments()->create([
            'plan_id' => $plan->id, 'amount' => 5, 'currency' => 'USD',
            'gateway' => 'stripe', 'gateway_session_id' => 'cs_test_returned_1', 'status' => 'pending',
        ]);
        config(['services.stripe.secret' => 'sk_test_placeholder']);
        Sanctum::actingAs($seeker, ['role:seeker']);

        ApiRequestor::setHttpClient($this->fakeStripeSession($payment->id));
        try {
            $this->getJson('/api/payments/history?session_id=cs_test_returned_1')
                ->assertOk()->assertJsonPath('data.items.0.status', 'paid');
            $this->getJson('/api/me')->assertOk()
                ->assertJsonPath('data.user.interview_prep.access_active', true);
            $this->assertNotNull($payment->fresh()->paid_at);
        } finally {
            ApiRequestor::setHttpClient(CurlClient::instance());
        }
    }

    public function test_new_interview_checkout_records_jod_and_charges_usd_equivalent(): void
    {
        $seeker = $this->seeker();
        $this->seed(PlansSeeder::class);
        $plan = Plan::query()->where('slug', 'student-interview-30-day')->firstOrFail();
        config([
            'services.stripe.secret' => 'sk_test_placeholder',
            'services.stripe.key' => 'pk_test_placeholder',
            'services.stripe.webhook_secret' => 'whsec_test_value',
        ]);
        Sanctum::actingAs($seeker, ['role:seeker']);

        $stripe = new class implements ClientInterface {
            public array $params = [];

            public function request($method, $absUrl, $headers, $params, $hasFile, $apiMode = 'v1', $maxNetworkRetries = null)
            {
                $this->params = $params;

                return [json_encode([
                    'id' => 'cs_test_interview_jod', 'object' => 'checkout.session',
                    'url' => 'https://checkout.stripe.com/test-interview',
                ]), 200, []];
            }
        };
        ApiRequestor::setHttpClient($stripe);
        try {
            $response = $this->postJson('/api/payments/checkout', ['plan_id' => $plan->id])->assertCreated();
            $this->assertDatabaseHas('payments', [
                'id' => $response->json('data.payment_id'), 'amount' => '5.00', 'currency' => 'JOD',
            ]);
            $this->assertSame('usd', $stripe->params['line_items'][0]['price_data']['currency']);
            $this->assertSame(705, $stripe->params['line_items'][0]['price_data']['unit_amount']);
            $this->assertSame('5.00', $stripe->params['metadata']['display_amount']);
            $this->assertSame('JOD', $stripe->params['metadata']['display_currency']);
            $this->assertSame('705', $stripe->params['payment_intent_data']['metadata']['charged_amount_cents']);
            $this->assertSame('USD', $stripe->params['payment_intent_data']['metadata']['charged_currency']);
        } finally {
            ApiRequestor::setHttpClient(CurlClient::instance());
        }
    }

    public function test_jod_interview_return_rejects_wrong_charge_and_accepts_verified_charge(): void
    {
        $seeker = $this->seeker();
        $this->seed(PlansSeeder::class);
        $plan = Plan::query()->where('slug', 'student-interview-30-day')->firstOrFail();
        $payment = $seeker->payments()->create([
            'plan_id' => $plan->id, 'amount' => 5, 'currency' => 'JOD',
            'gateway' => 'stripe', 'gateway_session_id' => 'cs_test_returned_1', 'status' => 'pending',
        ]);
        config(['services.stripe.secret' => 'sk_test_placeholder']);
        Sanctum::actingAs($seeker, ['role:seeker']);

        ApiRequestor::setHttpClient($this->fakeStripeSession($payment->id, 500, 'JOD'));
        try {
            $this->getJson('/api/payments/history?session_id=cs_test_returned_1')
                ->assertOk()->assertJsonPath('data.items.0.status', 'pending');
            $this->getJson('/api/me')->assertOk()->assertJsonPath('data.user.interview_prep.access_active', false);
        } finally {
            ApiRequestor::setHttpClient(CurlClient::instance());
        }

        ApiRequestor::setHttpClient($this->fakeStripeSession($payment->id, 705, 'JOD', 'jod'));
        try {
            $this->getJson('/api/payments/history?session_id=cs_test_returned_1')
                ->assertOk()->assertJsonPath('data.items.0.status', 'pending');
        } finally {
            ApiRequestor::setHttpClient(CurlClient::instance());
        }

        ApiRequestor::setHttpClient($this->fakeStripeSession($payment->id, 705, 'JOD', 'usd', 'USD'));
        try {
            $this->getJson('/api/payments/history?session_id=cs_test_returned_1')
                ->assertOk()->assertJsonPath('data.items.0.status', 'pending');
        } finally {
            ApiRequestor::setHttpClient(CurlClient::instance());
        }

        ApiRequestor::setHttpClient($this->fakeStripeSession($payment->id, 705, 'JOD'));
        try {
            $this->getJson('/api/payments/history?session_id=cs_test_returned_1')
                ->assertOk()->assertJsonPath('data.items.0.status', 'paid');
            $this->getJson('/api/me')->assertOk()->assertJsonPath('data.user.interview_prep.access_active', true);
        } finally {
            ApiRequestor::setHttpClient(CurlClient::instance());
        }
    }

    public function test_stripe_return_cannot_activate_another_students_payment(): void
    {
        $owner = $this->seeker();
        $student = $this->seeker();
        $this->seed(PlansSeeder::class);
        $plan = Plan::query()->where('slug', 'student-interview-30-day')->firstOrFail();
        $payment = $owner->payments()->create([
            'plan_id' => $plan->id, 'amount' => 5, 'currency' => 'USD',
            'gateway' => 'stripe', 'gateway_session_id' => 'cs_test_returned_1', 'status' => 'pending',
        ]);
        config(['services.stripe.secret' => 'sk_test_placeholder']);
        Sanctum::actingAs($student, ['role:seeker']);

        ApiRequestor::setHttpClient($this->fakeStripeSession($payment->id));
        try {
            $this->getJson('/api/payments/history?session_id=cs_test_returned_1')
                ->assertOk()->assertJsonCount(0, 'data.items');
            $this->assertSame('pending', $payment->fresh()->status);
        } finally {
            ApiRequestor::setHttpClient(CurlClient::instance());
        }
    }

    public function test_stripe_return_does_not_activate_a_payment_with_wrong_amount(): void
    {
        $seeker = $this->seeker();
        $this->seed(PlansSeeder::class);
        $plan = Plan::query()->where('slug', 'student-interview-30-day')->firstOrFail();
        $payment = $seeker->payments()->create([
            'plan_id' => $plan->id, 'amount' => 5, 'currency' => 'USD',
            'gateway' => 'stripe', 'gateway_session_id' => 'cs_test_returned_1', 'status' => 'pending',
        ]);
        config(['services.stripe.secret' => 'sk_test_placeholder']);
        Sanctum::actingAs($seeker, ['role:seeker']);

        ApiRequestor::setHttpClient($this->fakeStripeSession($payment->id, 999));
        try {
            $this->getJson('/api/payments/history?session_id=cs_test_returned_1')
                ->assertOk()->assertJsonPath('data.items.0.status', 'pending');
            $this->getJson('/api/me')->assertOk()
                ->assertJsonPath('data.user.interview_prep.access_active', false);
        } finally {
            ApiRequestor::setHttpClient(CurlClient::instance());
        }
    }

    private function fakeStripeSession(int $paymentId, int $amount = 500, string $recordedCurrency = 'USD', string $stripeCurrency = 'usd', string $displayCurrency = 'JOD'): ClientInterface
    {
        return new class($paymentId, $amount, $recordedCurrency, $stripeCurrency, $displayCurrency) implements ClientInterface {
            public function __construct(private int $paymentId, private int $amount, private string $recordedCurrency, private string $stripeCurrency, private string $displayCurrency) {}

            public function request($method, $absUrl, $headers, $params, $hasFile, $apiMode = 'v1', $maxNetworkRetries = null)
            {
                $metadata = ['payment_id' => (string) $this->paymentId];
                if ($this->recordedCurrency === 'JOD') {
                    $metadata['display_amount'] = '5.00';
                    $metadata['display_currency'] = $this->displayCurrency;
                    $metadata['charged_amount_cents'] = '705';
                    $metadata['charged_currency'] = 'USD';
                }
                $session = [
                    'id' => 'cs_test_returned_1', 'object' => 'checkout.session',
                    'mode' => 'payment', 'status' => 'complete', 'payment_status' => 'paid',
                    'client_reference_id' => (string) $this->paymentId,
                    'metadata' => $metadata,
                    'amount_total' => $this->amount, 'currency' => $this->stripeCurrency,
                ];

                return [json_encode($session, JSON_THROW_ON_ERROR), 200, []];
            }
        };
    }

    public function test_company_can_select_its_plan_and_confirm_its_own_demo_payment(): void
    {
        config(['services.stripe.secret' => '', 'services.stripe.key' => '']);
        $company = $this->company();
        $this->seed(PlansSeeder::class);
        Sanctum::actingAs($company, ['role:company']);

        $plan = $this->getJson('/api/plans?role=company')->assertOk()
            ->assertJsonPath('data.items.0.slug', 'company-pro')->json('data.items.0.id');
        $paymentId = $this->postJson('/api/payments/checkout', ['plan_id' => $plan])
            ->assertCreated()->json('data.payment_id');
        $this->postJson('/api/payments/demo-confirm/'.$paymentId)->assertOk()->assertJsonPath('data.plan', 'pro');
        $this->assertSame('pro', $company->fresh()->plan);
        $this->getJson('/api/payments/history')->assertOk()->assertJsonPath('data.items.0.payable.role', 'company');
    }

    public function test_valid_stripe_webhook_completes_payment_once_and_admin_sees_revenue(): void
    {
        $seeker = $this->seeker();
        $plan = $this->plan();
        $payment = $seeker->payments()->create([
            'plan_id' => $plan->id,
            'amount' => $plan->price,
            'currency' => 'USD',
            'gateway' => 'stripe',
            'gateway_session_id' => 'cs_test_123',
            'status' => 'pending',
        ]);
        config(['services.stripe.webhook_secret' => 'whsec_test_value']);
        Sanctum::actingAs($seeker, ['role:seeker']);

        $body = json_encode([
            'id' => 'evt_test_123',
            'object' => 'event',
            'api_version' => '2025-02-24.acacia',
            'created' => time(),
            'type' => 'checkout.session.completed',
            'data' => ['object' => [
                'id' => 'cs_test_123',
                'object' => 'checkout.session',
                'payment_status' => 'paid',
                'client_reference_id' => (string) $payment->id,
                'metadata' => ['payment_id' => (string) $payment->id],
                'amount_total' => 999,
                'currency' => 'usd',
            ]],
        ], JSON_THROW_ON_ERROR);
        $timestamp = time();
        $signature = 't='.$timestamp.',v1='.hash_hmac('sha256', $timestamp.'.'.$body, 'whsec_test_value');

        $webhookRequest = fn () => $this->call('POST', '/api/payments/webhook', [], [], [], [
            'CONTENT_TYPE' => 'application/json', 'HTTP_STRIPE_SIGNATURE' => $signature,
        ], $body);
        $webhookRequest()->assertOk()->assertJsonPath('data.processed', true);
        $this->assertDatabaseHas('payments', ['id' => $payment->id, 'status' => 'paid']);
        $this->assertSame('pro', $seeker->fresh()->plan);
        $expiration = $seeker->fresh()->plan_expires_at;
        $webhookRequest()->assertOk()->assertJsonPath('data.processed', true);
        $this->assertTrue($seeker->fresh()->plan_expires_at->equalTo($expiration));

        $admin = Admin::query()->create(['username' => 'Billing Admin', 'email' => 'billing-admin@example.com', 'role' => 'admin', 'password' => 'secret-password']);
        Sanctum::actingAs($admin, ['role:admin']);
        $this->getJson('/api/admin/stats')->assertOk()->assertJsonPath('data.total_revenue', '9.99');
        $this->getJson('/api/admin/payments?status=paid')->assertOk()->assertJsonPath('data.items.0.id', $payment->id)
            ->assertJsonPath('data.items.0.mode', 'test')->assertJsonPath('data.totals.0.currency', 'USD')
            ->assertJsonPath('data.totals.0.transactions', 1);
    }

    public function test_stripe_webhook_unlocks_interview_pass_without_changing_pro_plan(): void
    {
        $seeker = $this->seeker();
        $this->seed(PlansSeeder::class);
        $plan = Plan::query()->where('slug', 'student-interview-30-day')->firstOrFail();
        $payment = $seeker->payments()->create([
            'plan_id' => $plan->id, 'amount' => 5, 'currency' => 'JOD',
            'gateway' => 'stripe', 'gateway_session_id' => 'cs_test_interview_1', 'status' => 'pending',
        ]);
        config(['services.stripe.webhook_secret' => 'whsec_interview_test']);

        $body = json_encode([
            'id' => 'evt_interview_1', 'object' => 'event', 'created' => time(),
            'type' => 'checkout.session.completed',
            'data' => ['object' => [
                'id' => 'cs_test_interview_1', 'object' => 'checkout.session',
                'mode' => 'payment', 'status' => 'complete',
                'payment_status' => 'paid', 'client_reference_id' => (string) $payment->id,
                'metadata' => [
                    'payment_id' => (string) $payment->id,
                    'display_amount' => '5.00', 'display_currency' => 'JOD',
                    'charged_amount_cents' => '705', 'charged_currency' => 'USD',
                ],
                'amount_total' => 705, 'currency' => 'usd',
            ]],
        ], JSON_THROW_ON_ERROR);
        $timestamp = time();
        $signature = 't='.$timestamp.',v1='.hash_hmac('sha256', $timestamp.'.'.$body, 'whsec_interview_test');

        $badBody = str_replace('"charged_amount_cents":"705"', '"charged_amount_cents":"500"', $body);
        $badSignature = 't='.$timestamp.',v1='.hash_hmac('sha256', $timestamp.'.'.$badBody, 'whsec_interview_test');
        $this->call('POST', '/api/payments/webhook', [], [], [], [
            'CONTENT_TYPE' => 'application/json', 'HTTP_STRIPE_SIGNATURE' => $badSignature,
        ], $badBody)->assertBadRequest();
        $this->assertSame('pending', $payment->fresh()->status);

        $send = fn () => $this->call('POST', '/api/payments/webhook', [], [], [], [
            'CONTENT_TYPE' => 'application/json', 'HTTP_STRIPE_SIGNATURE' => $signature,
        ], $body);
        $send()->assertOk()->assertJsonPath('data.processed', true);
        $this->assertSame('paid', $payment->fresh()->status);
        $this->assertSame('free', $seeker->fresh()->plan);
        $this->assertNull($seeker->fresh()->plan_expires_at);
        Sanctum::actingAs($seeker, ['role:seeker']);
        $this->getJson('/api/me')->assertOk()->assertJsonPath('data.user.interview_prep.access_active', true);
        $send()->assertOk();
        $this->assertDatabaseCount('payments', 1);
    }

    public function test_signed_stripe_failure_event_marks_pending_payment_failed_without_upgrading(): void
    {
        $seeker = $this->seeker();
        $plan = $this->plan();
        $payment = $seeker->payments()->create([
            'plan_id' => $plan->id, 'amount' => $plan->price, 'currency' => 'USD',
            'gateway' => 'stripe', 'gateway_session_id' => 'cs_expired_1', 'status' => 'pending',
        ]);
        config(['services.stripe.webhook_secret' => 'whsec_test_value']);
        $body = json_encode([
            'id' => 'evt_expired_1', 'object' => 'event', 'created' => time(),
            'type' => 'checkout.session.expired',
            'data' => ['object' => [
                'id' => 'cs_expired_1', 'object' => 'checkout.session',
                'metadata' => ['payment_id' => (string) $payment->id],
            ]],
        ], JSON_THROW_ON_ERROR);
        $timestamp = time();
        $signature = 't='.$timestamp.',v1='.hash_hmac('sha256', $timestamp.'.'.$body, 'whsec_test_value');

        $this->call('POST', '/api/payments/webhook', [], [], [], [
            'CONTENT_TYPE' => 'application/json', 'HTTP_STRIPE_SIGNATURE' => $signature,
        ], $body)->assertOk()->assertJsonPath('data.processed', true);
        $this->assertDatabaseHas('payments', ['id' => $payment->id, 'status' => 'failed']);
        $this->assertSame('free', $seeker->fresh()->plan);
    }

    private function seeker(): Seeker
    {
        return Seeker::query()->create([
            'first name' => 'Nora', 'last name' => 'Ali', 'email' => 'nora-'.uniqid().'@example.com',
            'hashed password' => '', 'password' => 'secret-password', 'headline' => 'Engineer', 'biography' => 'Backend engineer',
            'resume url' => '', 'linkedIn url' => '', 'skills' => '["PHP","Laravel"]', 'location' => 'Amman', 'major' => 'Engineering',
        ]);
    }

    private function company(): Company
    {
        return Company::query()->create([
            'company_name' => 'Quota Test Employer', 'industry' => 'Engineering', 'description' => 'Test company',
            'location' => 'Amman', 'email' => 'quota-'.uniqid().'@example.com', 'password' => 'secret-password',
        ]);
    }

    private function jobPost(Company $company, string $title): JobPost
    {
        $category = Category::query()->firstOrCreate(['category_name' => 'Engineering']);

        return JobPost::query()->create([
            'company_id' => $company->company_id, 'title' => $title, 'content' => 'Build reliable software services.',
            'post_type' => 'job', 'status' => 'active', 'category_id' => $category->category_id, 'location' => 'Amman',
        ]);
    }

    private function plan(): Plan
    {
        return Plan::query()->create([
            'name' => 'Seeker Pro', 'slug' => 'seeker-pro', 'target_role' => 'seeker', 'price' => 9.99,
            'currency' => 'USD', 'duration_days' => 30, 'features' => ['Unlimited AI analysis'], 'is_active' => true,
        ]);
    }
}
