<?php

namespace App\Services;

use App\Exceptions\PaymentGatewayException;
use App\Models\Company;
use App\Models\FeaturedPromotion;
use App\Models\JobPost;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Stripe\Exception\ApiErrorException;
use Stripe\StripeClient;
use Stripe\Webhook;
use Throwable;

class FeaturedPromotionService
{
    public function totals(?int $companyId = null): array
    {
        $promotions = FeaturedPromotion::query()->where('status', 'paid')->where('currency', 'JOD');
        if ($companyId !== null) {
            $promotions->where('company_id', $companyId);
        }

        return [
            'amount' => number_format((float) (clone $promotions)->sum('amount'), 3, '.', ''),
            'purchases' => (clone $promotions)->count(),
            'currency' => 'JOD',
        ];
    }

    public function checkout(Company $company, array $postIds): array
    {
        if (! $company->is_active || $company->verification_status !== 'verified') {
            throw ValidationException::withMessages(['post_ids' => 'Company verification is required before promoting opportunities.']);
        }

        $secret = trim((string) config('services.stripe.secret'));
        if ($secret === '' || blank(config('services.stripe.key')) || blank(config('services.stripe.webhook_secret'))) {
            throw new PaymentGatewayException('Stripe payment is not configured.');
        }

        $posts = JobPost::query()->where('company_id', $company->company_id)
            ->whereIn('post_id', $postIds)->where('status', 'active')->where('is_featured', false)->get();
        if ($posts->count() !== count($postIds)) {
            throw ValidationException::withMessages(['post_ids' => 'Choose active, unfeatured opportunities owned by your company.']);
        }

        $promotion = FeaturedPromotion::query()->create([
            'company_id' => $company->company_id,
            'post_ids' => $postIds,
            'amount' => '10.000',
            'currency' => 'JOD',
            'status' => 'pending',
        ]);

        try {
            $frontend = rtrim((string) config('services.frontend_url'), '/');
            $session = (new StripeClient($secret))->checkout->sessions->create([
                'mode' => 'payment',
                'payment_method_types' => ['card'],
                'success_url' => $frontend.'/company/jobs?feature_id='.$promotion->id.'&session_id={CHECKOUT_SESSION_ID}',
                'cancel_url' => $frontend.'/company/jobs?feature_cancelled=1',
                'customer_email' => $company->email,
                'client_reference_id' => (string) $promotion->id,
                'metadata' => ['purpose' => 'featured_promotion', 'promotion_id' => (string) $promotion->id],
                'line_items' => [[
                    'quantity' => 1,
                    'price_data' => [
                        'currency' => 'jod',
                        'unit_amount' => 10000,
                        'product_data' => ['name' => 'CareerHub featured opportunities'],
                    ],
                ]],
            ]);
            $promotion->update(['stripe_session_id' => $session->id]);

            return ['promotion_id' => $promotion->id, 'checkout_url' => $session->url, 'amount' => $promotion->amount, 'currency' => 'JOD'];
        } catch (ApiErrorException $exception) {
            $promotion->update(['status' => 'failed']);
            report($exception);
            throw new PaymentGatewayException($exception->getMessage());
        } catch (Throwable $exception) {
            $promotion->update(['status' => 'failed']);
            report($exception);
            throw new PaymentGatewayException('Stripe checkout could not be started.');
        }
    }

    public function checkReturn(Company $company, int $promotionId, ?string $sessionId): FeaturedPromotion
    {
        $promotion = FeaturedPromotion::query()->where('company_id', $company->company_id)->findOrFail($promotionId);
        if ($promotion->status !== 'pending' || ! $sessionId || $sessionId !== $promotion->stripe_session_id) {
            return $promotion;
        }

        $secret = trim((string) config('services.stripe.secret'));
        if ($secret === '') {
            throw new PaymentGatewayException('Stripe payment is not configured.');
        }

        try {
            $session = (new StripeClient($secret))->checkout->sessions->retrieve($sessionId, []);
        } catch (ApiErrorException $exception) {
            report($exception);
            throw new PaymentGatewayException($exception->getMessage());
        } catch (Throwable $exception) {
            report($exception);
            throw new PaymentGatewayException('Stripe payment could not be verified.');
        }

        if ($this->sessionMatches($promotion, $session)) {
            $this->markPaid($promotion);
        }

        return $promotion->fresh();
    }

    public function processWebhook(string $payload, string $signature): ?bool
    {
        try {
            $event = Webhook::constructEvent($payload, $signature, (string) config('services.stripe.webhook_secret'));
        } catch (Throwable $exception) {
            throw new PaymentGatewayException('Invalid Stripe webhook signature or payload.');
        }

        $session = $event->data->object;
        if (($session->metadata->purpose ?? null) !== 'featured_promotion') {
            return null;
        }

        $promotion = FeaturedPromotion::query()->findOrFail((int) ($session->metadata->promotion_id ?? 0));
        if ($promotion->stripe_session_id !== $session->id) {
            throw new PaymentGatewayException('The Stripe session does not match this promotion.');
        }

        if (in_array($event->type, ['checkout.session.expired', 'checkout.session.async_payment_failed'], true)) {
            if ($promotion->status === 'pending') {
                $promotion->update(['status' => 'failed']);

                return true;
            }

            return false;
        }

        if (! in_array($event->type, ['checkout.session.completed', 'checkout.session.async_payment_succeeded'], true)) {
            return false;
        }

        if (! $this->sessionMatches($promotion, $session)) {
            throw new PaymentGatewayException('The Stripe amount, currency, or payment status does not match this promotion.');
        }

        $this->markPaid($promotion);

        return true;
    }

    private function sessionMatches(FeaturedPromotion $promotion, object $session): bool
    {
        return $session->id === $promotion->stripe_session_id
            && $session->mode === 'payment'
            && $session->status === 'complete'
            && $session->payment_status === 'paid'
            && (string) $session->client_reference_id === (string) $promotion->id
            && (string) ($session->metadata->promotion_id ?? '') === (string) $promotion->id
            && ($session->metadata->purpose ?? '') === 'featured_promotion'
            && strtolower((string) $session->currency) === 'jod'
            && (int) $session->amount_total === 10000
            && $promotion->currency === 'JOD'
            && (float) $promotion->amount === 10.0;
    }

    private function markPaid(FeaturedPromotion $promotion): void
    {
        DB::transaction(function () use ($promotion): void {
            $locked = FeaturedPromotion::query()->whereKey($promotion->id)->lockForUpdate()->firstOrFail();
            if ($locked->status === 'paid') {
                return;
            }
            if ($locked->status !== 'pending') {
                throw new PaymentGatewayException('Only a pending promotion can be completed.');
            }

            JobPost::query()->where('company_id', $locked->company_id)
                ->whereIn('post_id', $locked->post_ids)->update(['is_featured' => true]);
            $locked->update(['status' => 'paid', 'paid_at' => now()]);
        });
    }
}
