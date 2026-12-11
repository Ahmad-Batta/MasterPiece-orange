<?php

namespace Tests\Feature;

use App\Models\Company;
use App\Models\FeaturedPromotion;
use App\Models\JobPost;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Stripe\ApiRequestor;
use Stripe\HttpClient\ClientInterface;
use Stripe\HttpClient\CurlClient;
use Tests\TestCase;

class FeaturedPromotionTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_requires_a_verified_company_and_stripe_secret(): void
    {
        $company = $this->company();
        Sanctum::actingAs($company, ['role:company']);

        config(['services.stripe.secret' => '']);
        $this->postJson('/api/company/featured-checkout')->assertStatus(502);
        $this->assertDatabaseCount('featured_promotions', 0);

        $company->update(['verification_status' => 'unverified']);
        $this->getJson('/api/company/featured-credits')->assertJsonPath('data.can_buy', false);
        $this->postJson('/api/company/featured-checkout')->assertUnprocessable();
    }

    public function test_checkout_charges_usd_and_keeps_jod_in_records_and_metadata(): void
    {
        $company = $this->company();
        Sanctum::actingAs($company, ['role:company']);
        config([
            'services.stripe.secret' => 'sk_test_example',
            'services.stripe.key' => '',
            'services.stripe.webhook_secret' => '',
        ]);

        $stripe = new class implements ClientInterface {
            public array $params = [];

            public function request($method, $absUrl, $headers, $params, $hasFile, $apiMode = 'v1', $maxNetworkRetries = null)
            {
                $this->params = $params;

                return [json_encode([
                    'id' => 'cs_test_featured_created', 'object' => 'checkout.session',
                    'url' => 'https://checkout.stripe.com/test-featured',
                ]), 200, []];
            }
        };
        ApiRequestor::setHttpClient($stripe);
        try {
            $this->postJson('/api/company/featured-checkout')
                ->assertCreated()->assertJsonPath('data.currency', 'JOD')
                ->assertJsonPath('data.amount', '10.000')
                ->assertJsonPath('data.credits', 5);
            $this->assertSame('usd', $stripe->params['line_items'][0]['price_data']['currency']);
            $this->assertSame(['card'], $stripe->params['allowed_payment_method_types']);
            $this->assertArrayNotHasKey('payment_method_types', $stripe->params);
            $this->assertSame(1410, $stripe->params['line_items'][0]['price_data']['unit_amount']);
            $this->assertSame('10.000', $stripe->params['metadata']['display_amount']);
            $this->assertSame('JOD', $stripe->params['metadata']['display_currency']);
            $this->assertSame('1410', $stripe->params['payment_intent_data']['metadata']['charged_amount_cents']);
            $this->assertStringContainsString('/company/jobs?feature_id=', $stripe->params['success_url']);
            $this->assertStringContainsString('session_id={CHECKOUT_SESSION_ID}', $stripe->params['success_url']);
            $this->assertStringContainsString('/company/jobs?feature_cancelled=1', $stripe->params['cancel_url']);
            $this->assertDatabaseHas('featured_promotions', [
                'company_id' => $company->company_id, 'amount' => '10.000', 'currency' => 'JOD',
                'stripe_session_id' => 'cs_test_featured_created', 'status' => 'pending',
            ]);
            $this->assertSame([], FeaturedPromotion::query()->first()->post_ids);
        } finally {
            ApiRequestor::setHttpClient(CurlClient::instance());
        }
    }

    public function test_signed_usd_webhook_grants_five_credits_then_each_feature_uses_one(): void
    {
        $company = $this->company();
        $posts = [];
        for ($number = 1; $number <= 6; $number++) {
            $posts[] = $this->makePost($company, 'Opportunity '.$number);
        }
        $promotion = FeaturedPromotion::create([
            'company_id' => $company->company_id,
            'post_ids' => [],
            'amount' => '10.000',
            'currency' => 'JOD',
            'stripe_session_id' => 'cs_test_featured',
            'status' => 'pending',
        ]);
        config(['services.stripe.webhook_secret' => 'whsec_example']);

        $invalid = $this->event($promotion, 'jod', 1410);
        $this->sendEvent($invalid)->assertBadRequest();
        $this->assertSame('pending', $promotion->fresh()->status);

        $wrongAmount = $this->event($promotion, 'usd', 1000);
        $this->sendEvent($wrongAmount)->assertBadRequest();
        $this->assertSame('pending', $promotion->fresh()->status);

        $valid = $this->event($promotion, 'usd', 1410);
        $this->sendEvent($valid)
            ->assertOk()->assertJsonPath('data.processed', true);
        $this->sendEvent($valid)->assertOk();
        $this->assertSame('paid', $promotion->fresh()->status);
        Sanctum::actingAs($company, ['role:company']);
        $this->getJson('/api/company/featured-credits')->assertOk()
            ->assertJsonPath('data.remaining_credits', 5)
            ->assertJsonPath('data.can_buy', true);

        for ($number = 0; $number < 5; $number++) {
            $this->postJson('/api/company/jobs/'.$posts[$number]->post_id.'/feature')
                ->assertOk()->assertJsonPath('data.remaining_credits', 4 - $number);
            $this->assertTrue($posts[$number]->fresh()->is_featured);
        }
        $this->postJson('/api/company/jobs/'.$posts[5]->post_id.'/feature')
            ->assertStatus(402)->assertJsonPath('errors.credits.0', 'FEATURE_CREDITS_EXHAUSTED');
        $this->assertFalse($posts[5]->fresh()->is_featured);
        $this->getJson('/api/company/featured-credits')->assertJsonPath('data.remaining_credits', 0);
        $this->assertCount(5, $promotion->fresh()->post_ids);
        $this->getJson('/api/opportunities')->assertOk()
            ->assertJsonPath('data.items.0.id', $posts[4]->post_id)
            ->assertJsonPath('data.items.0.is_featured', true);

        Sanctum::actingAs($this->company(), ['role:company']);
        $this->getJson('/api/company/featured-promotions/'.$promotion->id)->assertNotFound();
    }

    public function test_credit_cannot_feature_another_company_or_an_already_featured_post(): void
    {
        $company = $this->company();
        $other = $this->company();
        $ownedPost = $this->makePost($company, 'Owned');
        $otherPost = $this->makePost($other, 'Other');
        FeaturedPromotion::create([
            'company_id' => $company->company_id, 'post_ids' => [],
            'amount' => '10.000', 'currency' => 'JOD', 'status' => 'paid',
        ]);
        Sanctum::actingAs($company, ['role:company']);

        $this->postJson('/api/company/jobs/'.$otherPost->post_id.'/feature')->assertNotFound();
        $this->postJson('/api/company/jobs/'.$ownedPost->post_id.'/feature')->assertOk();
        $this->postJson('/api/company/jobs/'.$ownedPost->post_id.'/feature')->assertUnprocessable();
        $this->getJson('/api/company/featured-credits')->assertJsonPath('data.remaining_credits', 4);
    }

    public function test_verified_checkout_return_grants_credits_without_a_webhook(): void
    {
        $company = $this->company();
        $promotion = FeaturedPromotion::create([
            'company_id' => $company->company_id, 'post_ids' => [],
            'amount' => '10.000', 'currency' => 'JOD',
            'stripe_session_id' => 'cs_test_returned_featured', 'status' => 'pending',
        ]);
        Sanctum::actingAs($company, ['role:company']);
        config(['services.stripe.secret' => 'sk_test_example']);

        $stripe = new class($promotion) implements ClientInterface {
            public function __construct(private readonly FeaturedPromotion $promotion) {}

            public function request($method, $absUrl, $headers, $params, $hasFile, $apiMode = 'v1', $maxNetworkRetries = null)
            {
                return [json_encode([
                    'id' => $this->promotion->stripe_session_id,
                    'object' => 'checkout.session', 'mode' => 'payment',
                    'status' => 'complete', 'payment_status' => 'paid',
                    'currency' => 'usd', 'amount_total' => 1410,
                    'client_reference_id' => (string) $this->promotion->id,
                    'metadata' => [
                        'purpose' => 'featured_promotion',
                        'promotion_id' => (string) $this->promotion->id,
                        'display_amount' => '10.000', 'display_currency' => 'JOD',
                        'charged_amount_cents' => '1410', 'charged_currency' => 'USD',
                    ],
                ]), 200, []];
            }
        };
        ApiRequestor::setHttpClient($stripe);
        try {
            $this->getJson('/api/company/featured-promotions/'.$promotion->id.'?session_id=cs_test_returned_featured')
                ->assertOk()->assertJsonPath('data.status', 'paid')
                ->assertJsonPath('data.remaining_credits', 5);
            $this->getJson('/api/company/featured-promotions/'.$promotion->id.'?session_id=cs_test_returned_featured')
                ->assertJsonPath('data.remaining_credits', 5);
        } finally {
            ApiRequestor::setHttpClient(CurlClient::instance());
        }
    }

    public function test_older_pending_purchase_still_features_its_selected_posts(): void
    {
        $company = $this->company();
        $post = $this->makePost($company, 'Older purchase');
        $promotion = FeaturedPromotion::create([
            'company_id' => $company->company_id, 'post_ids' => [$post->post_id],
            'amount' => '10.000', 'currency' => 'JOD',
            'stripe_session_id' => 'cs_test_older_featured', 'status' => 'pending',
        ]);
        config(['services.stripe.webhook_secret' => 'whsec_example']);

        $this->sendEvent($this->event($promotion, 'usd', 1410))->assertOk();
        $this->assertTrue($post->fresh()->is_featured);
        Sanctum::actingAs($company, ['role:company']);
        $this->getJson('/api/company/featured-credits')->assertJsonPath('data.remaining_credits', 4);
    }

    public function test_a_new_pack_adds_five_credits_after_the_first_pack_is_used(): void
    {
        $company = $this->company();
        $used = [];
        for ($number = 1; $number <= 5; $number++) {
            $used[] = $this->makePost($company, 'Used '.$number)->post_id;
        }
        $next = $this->makePost($company, 'Next');
        FeaturedPromotion::create([
            'company_id' => $company->company_id, 'post_ids' => $used,
            'amount' => '10.000', 'currency' => 'JOD', 'status' => 'paid',
        ]);
        FeaturedPromotion::create([
            'company_id' => $company->company_id, 'post_ids' => [],
            'amount' => '10.000', 'currency' => 'JOD', 'status' => 'paid',
        ]);
        Sanctum::actingAs($company, ['role:company']);

        $this->getJson('/api/company/featured-credits')->assertJsonPath('data.remaining_credits', 5);
        $this->postJson('/api/company/jobs/'.$next->post_id.'/feature')
            ->assertOk()->assertJsonPath('data.remaining_credits', 4);
    }

    private function company(): Company
    {
        return Company::create([
            'company_name' => 'Training provider', 'industry' => 'IT', 'description' => '',
            'location' => 'Amman', 'email' => uniqid().'@example.test',
            'provider_type' => 'internship_provider', 'verification_status' => 'verified', 'is_active' => true,
        ]);
    }

    private function makePost(Company $company, string $title): JobPost
    {
        return JobPost::create([
            'company_id' => $company->company_id, 'title' => $title,
            'content' => 'Practical training', 'post_type' => 'internship', 'status' => 'active',
        ]);
    }

    private function event(FeaturedPromotion $promotion, string $currency, int $amount): array
    {
        $payload = json_encode([
            'id' => 'evt_featured_test',
            'type' => 'checkout.session.completed',
            'data' => ['object' => [
                'id' => $promotion->stripe_session_id,
                'mode' => 'payment', 'status' => 'complete', 'payment_status' => 'paid',
                'currency' => $currency, 'amount_total' => $amount,
                'client_reference_id' => (string) $promotion->id,
                'metadata' => [
                    'purpose' => 'featured_promotion', 'promotion_id' => (string) $promotion->id,
                    'display_amount' => '10.000', 'display_currency' => 'JOD',
                    'charged_amount_cents' => '1410', 'charged_currency' => 'USD',
                ],
            ]],
        ]);
        $time = time();
        $signature = hash_hmac('sha256', $time.'.'.$payload, 'whsec_example');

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
