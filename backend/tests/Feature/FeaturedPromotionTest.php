<?php

namespace Tests\Feature;

use App\Models\Company;
use App\Models\FeaturedPromotion;
use App\Models\JobPost;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class FeaturedPromotionTest extends TestCase
{
    use RefreshDatabase;

    public function test_featured_promotion_requires_owned_posts_and_stripe_configuration(): void
    {
        $company = $this->company();
        $other = $this->company();
        $otherPost = $this->makePost($other, 'Other');
        Sanctum::actingAs($company, ['role:company']);

        $this->postJson('/api/company/featured-checkout', ['post_ids' => []])->assertUnprocessable();
        $this->postJson('/api/company/featured-checkout', ['post_ids' => [1, 1]])->assertUnprocessable();
        $this->postJson('/api/company/featured-checkout', ['post_ids' => [1, 2, 3, 4, 5, 6]])->assertUnprocessable();

        config(['services.stripe.secret' => 'sk_test_example', 'services.stripe.key' => 'pk_test_example', 'services.stripe.webhook_secret' => 'whsec_example']);
        $this->postJson('/api/company/featured-checkout', ['post_ids' => [$otherPost->post_id]])
            ->assertUnprocessable()->assertJsonValidationErrors('post_ids');

        config(['services.stripe.secret' => '']);
        $post = $this->makePost($company, 'Owned');
        $this->postJson('/api/company/featured-checkout', ['post_ids' => [$post->post_id]])
            ->assertStatus(502);
        $this->assertDatabaseCount('featured_promotions', 0);
    }

    public function test_signed_jod_webhook_features_posts_and_public_list_orders_them_first(): void
    {
        $company = $this->company();
        $featured = $this->makePost($company, 'Featured');
        $ordinary = $this->makePost($company, 'Ordinary');
        $promotion = FeaturedPromotion::create([
            'company_id' => $company->company_id,
            'post_ids' => [$featured->post_id],
            'amount' => '10.000',
            'currency' => 'JOD',
            'stripe_session_id' => 'cs_test_featured',
            'status' => 'pending',
        ]);
        config(['services.stripe.webhook_secret' => 'whsec_example']);

        $invalid = $this->event($promotion, 'usd', 10000);
        $this->sendEvent($invalid)->assertBadRequest();
        $this->assertFalse($featured->fresh()->is_featured);

        $wrongAmount = $this->event($promotion, 'jod', 1000);
        $this->sendEvent($wrongAmount)->assertBadRequest();
        $this->assertFalse($featured->fresh()->is_featured);

        $valid = $this->event($promotion, 'jod', 10000);
        $this->sendEvent($valid)
            ->assertOk()->assertJsonPath('data.processed', true);
        $this->sendEvent($valid)->assertOk();
        $this->assertSame('paid', $promotion->fresh()->status);
        $this->assertTrue($featured->fresh()->is_featured);
        $this->assertFalse($ordinary->fresh()->is_featured);
        $this->getJson('/api/opportunities')->assertOk()
            ->assertJsonPath('data.items.0.id', $featured->post_id)
            ->assertJsonPath('data.items.0.is_featured', true);

        Sanctum::actingAs($this->company(), ['role:company']);
        $this->getJson('/api/company/featured-promotions/'.$promotion->id)->assertNotFound();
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
                'metadata' => ['purpose' => 'featured_promotion', 'promotion_id' => (string) $promotion->id],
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
