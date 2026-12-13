<?php

namespace App\Services;

use App\Exceptions\PaymentGatewayException;
use App\Models\Company;
use App\Models\FeaturedPromotion;
use App\Models\JobPost;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Stripe\Exception\ApiErrorException;
use Stripe\StripeClient;
use Stripe\Webhook;
use Throwable;

class FeaturedPromotionService
{
    private const DISPLAY_AMOUNT = '10.000';

    private const USD_AMOUNT_CENTS = 1410;

    private const CREDITS_PER_PACK = 5;

    public function credits(Company $company): int
    {
        $promotions = FeaturedPromotion::query()
            ->where('company_id', $company->company_id)
            ->where('status', 'paid')
            ->where('currency', 'JOD')
            ->get();

        $remaining = 0;
        foreach ($promotions as $promotion) {
            $used = count($promotion->post_ids ?? []);
            $remaining += max(0, self::CREDITS_PER_PACK - $used);
        }

        return $remaining;
    }

    public function totals(?int $companyId = null): array
    {
        $promotions = FeaturedPromotion::query()->where('status', 'paid')->where('currency', 'JOD');
        if ($companyId !== null) {
            $promotions->where('company_id', $companyId);
        }

        $totals = $promotions->selectRaw('SUM(amount) AS amount, COUNT(*) AS purchases')->first();

        return [
            'amount' => number_format((float) $totals->amount, 3, '.', ''),
            'purchases' => (int) $totals->purchases,
            'currency' => 'JOD',
        ];
    }

    public function checkout(Company $company): array
    {
        if (! $company->is_active || $company->verification_status !== 'verified') {
            throw ValidationException::withMessages(['company' => 'Company verification is required before buying featured credits.']);
        }

        $secret = trim((string) config('services.stripe.secret'));
        if ($secret === '') {
            Log::warning('Featured credit checkout is missing Stripe configuration.', [
                'company_id' => $company->company_id,
            ]);
            throw new PaymentGatewayException('Stripe payment is not configured.');
        }

        $promotion = FeaturedPromotion::query()->create([
            'company_id' => $company->company_id,
            'post_ids' => [],
            'amount' => self::DISPLAY_AMOUNT,
            'currency' => 'JOD',
            'status' => 'pending',
        ]);

        try {
            $frontend = rtrim((string) config('services.frontend_url'), '/');
            if (! filter_var($frontend, FILTER_VALIDATE_URL) || ! in_array(parse_url($frontend, PHP_URL_SCHEME), ['http', 'https'], true)) {
                throw new PaymentGatewayException('The frontend URL is not configured correctly.');
            }
            $metadata = [
                'purpose' => 'featured_promotion',
                'promotion_id' => (string) $promotion->id,
                'display_amount' => self::DISPLAY_AMOUNT,
                'display_currency' => 'JOD',
                'charged_amount_cents' => (string) self::USD_AMOUNT_CENTS,
                'charged_currency' => 'USD',
            ];
            $session = (new StripeClient($secret))->checkout->sessions->create([
                'mode' => 'payment',
                'allowed_payment_method_types' => ['card'],
                'success_url' => $frontend.'/company/jobs?feature_id='.$promotion->id.'&session_id={CHECKOUT_SESSION_ID}',
                'cancel_url' => $frontend.'/company/jobs?feature_cancelled=1',
                'customer_email' => $company->email,
                'client_reference_id' => (string) $promotion->id,
                'metadata' => $metadata,
                'payment_intent_data' => ['metadata' => $metadata],
                'line_items' => [[
                    'quantity' => 1,
                    'price_data' => [
                        'currency' => 'usd',
                        'unit_amount' => self::USD_AMOUNT_CENTS,
                        'product_data' => ['name' => 'CareerHub 5 featured credits'],
                    ],
                ]],
            ]);
            $promotion->update(['stripe_session_id' => $session->id]);

            return ['promotion_id' => $promotion->id, 'checkout_url' => $session->url, 'amount' => $promotion->amount, 'currency' => 'JOD', 'credits' => self::CREDITS_PER_PACK];
        } catch (ApiErrorException $exception) {
            $promotion->update(['status' => 'failed']);
            Log::error('Featured credit checkout failed at Stripe.', [
                'company_id' => $company->company_id,
                'promotion_id' => $promotion->id,
                'stripe_code' => $exception->getStripeCode(),
                'http_status' => $exception->getHttpStatus(),
                'stripe_message' => $exception->getMessage(),
            ]);
            throw new PaymentGatewayException('Stripe checkout could not be started.');
        } catch (Throwable $exception) {
            $promotion->update(['status' => 'failed']);
            Log::error('Featured credit checkout failed.', [
                'company_id' => $company->company_id,
                'promotion_id' => $promotion->id,
                'error_type' => get_class($exception),
            ]);
            throw new PaymentGatewayException('Stripe checkout could not be started.');
        }
    }

    public function feature(Company $company, int $postId): ?int
    {
        return DB::transaction(function () use ($company, $postId): ?int {
            $post = JobPost::query()->where('company_id', $company->company_id)
                ->where('post_id', $postId)->lockForUpdate()->firstOrFail();
            if (! $company->is_active || $company->verification_status !== 'verified' || $post->status !== 'active' || $post->is_featured) {
                throw ValidationException::withMessages(['post' => 'Choose an active, unfeatured opportunity owned by a verified company.']);
            }

            $promotions = FeaturedPromotion::query()->where('company_id', $company->company_id)
                ->where('status', 'paid')->where('currency', 'JOD')
                ->orderBy('id')->lockForUpdate()->get();
            foreach ($promotions as $promotion) {
                $usedPostIds = $promotion->post_ids ?? [];
                if (count($usedPostIds) >= self::CREDITS_PER_PACK) {
                    continue;
                }

                $usedPostIds[] = $postId;
                $promotion->update(['post_ids' => $usedPostIds]);
                $post->update(['is_featured' => true]);

                return $this->credits($company);
            }

            return null;
        });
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
            Log::error('Featured credit return verification failed at Stripe.', [
                'company_id' => $company->company_id,
                'promotion_id' => $promotion->id,
                'stripe_code' => $exception->getStripeCode(),
                'http_status' => $exception->getHttpStatus(),
            ]);
            throw new PaymentGatewayException('Stripe payment could not be verified.');
        } catch (Throwable $exception) {
            Log::error('Featured credit return verification failed.', [
                'company_id' => $company->company_id,
                'promotion_id' => $promotion->id,
                'error_type' => get_class($exception),
            ]);
            throw new PaymentGatewayException('Stripe payment could not be verified.');
        }

        if ($this->sessionMatches($promotion, $session)) {
            $this->markPaid($promotion);
        } elseif (($session->status ?? null) === 'complete') {
            $this->logSessionMismatch($promotion, $session);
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
            $this->logSessionMismatch($promotion, $session);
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
            && (string) ($session->metadata->display_amount ?? '') === self::DISPLAY_AMOUNT
            && ($session->metadata->display_currency ?? '') === 'JOD'
            && (string) ($session->metadata->charged_amount_cents ?? '') === (string) self::USD_AMOUNT_CENTS
            && ($session->metadata->charged_currency ?? '') === 'USD'
            && strtolower((string) $session->currency) === 'usd'
            && (int) $session->amount_total === self::USD_AMOUNT_CENTS
            && $promotion->currency === 'JOD'
            && (float) $promotion->amount === 10.0;
    }

    private function logSessionMismatch(FeaturedPromotion $promotion, object $session): void
    {
        Log::warning('Featured credit Stripe session did not match the purchase.', [
            'promotion_id' => $promotion->id,
            'company_id' => $promotion->company_id,
            'mode' => $session->mode ?? null,
            'status' => $session->status ?? null,
            'payment_status' => $session->payment_status ?? null,
            'currency' => $session->currency ?? null,
            'amount_total' => $session->amount_total ?? null,
        ]);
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

            if ($locked->post_ids) {
                JobPost::query()->where('company_id', $locked->company_id)
                    ->whereIn('post_id', $locked->post_ids)->update(['is_featured' => true]);
            }
            $locked->update(['status' => 'paid', 'paid_at' => now()]);
        });
    }
}
