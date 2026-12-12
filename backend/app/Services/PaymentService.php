<?php

namespace App\Services;

use App\Exceptions\PaymentGatewayException;
use App\Models\Company;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Seeker;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;
use Stripe\StripeClient;
use Stripe\Webhook;
use Throwable;

class PaymentService
{
    private const USD_CENTS_PER_JOD = 141;

    public function checkout(Seeker|Company $payable, Plan $plan): array
    {
        $isInterviewPass = $plan->slug === 'student-interview-30-day';
        if ($isInterviewPass && ((float) $plan->price !== 5.0 || $plan->currency !== 'JOD')) {
            throw new PaymentGatewayException('The student interview pass price is not configured.');
        }

        $secret = trim((string) config('services.stripe.secret'));
        if ($secret === '' && ! app()->environment(['local', 'testing'])) {
            throw new PaymentGatewayException('Stripe secret key is missing.');
        }
        if ($secret !== '' && blank(config('services.stripe.key'))) {
            throw new PaymentGatewayException('Stripe publishable key is missing.');
        }
        if ($secret !== '' && blank(config('services.stripe.webhook_secret'))) {
            throw new PaymentGatewayException('Stripe webhook secret is missing.');
        }
        $gateway = $secret !== '' ? 'stripe' : 'demo';
        $payment = $payable->payments()->create([
            'plan_id' => $plan->id,
            'amount' => $plan->price,
            'currency' => strtoupper($plan->currency),
            'gateway' => $gateway,
            'status' => 'pending',
        ]);

        if ($gateway === 'demo') {
            return [
                'payment' => $payment,
                'checkout_url' => URL::temporarySignedRoute('api.payments.demo.checkout', now()->addHour(), ['paymentId' => $payment->id]),
                'gateway' => 'demo',
            ];
        }

        try {
            $stripeCurrency = strtolower($plan->currency);
            $stripeAmount = $this->minorAmount($plan->price, $plan->currency);
            $metadata = ['payment_id' => (string) $payment->id];
            if ($isInterviewPass) {
                $stripeCurrency = 'usd';
                $stripeAmount = $this->jodToUsdCents($stripeAmount);
                $metadata['display_amount'] = number_format((float) $plan->price, 2, '.', '');
                $metadata['display_currency'] = 'JOD';
                $metadata['charged_amount_cents'] = (string) $stripeAmount;
                $metadata['charged_currency'] = 'USD';
            }

            $session = (new StripeClient($secret))->checkout->sessions->create([
                'mode' => 'payment',
                'allowed_payment_method_types' => ['card'],
                'success_url' => rtrim((string) config('services.frontend_url'), '/').'/payments/success?session_id={CHECKOUT_SESSION_ID}',
                'cancel_url' => rtrim((string) config('services.frontend_url'), '/').'/payments/cancelled?payment_id='.$payment->id,
                'customer_email' => $payable->email,
                'client_reference_id' => (string) $payment->id,
                'metadata' => $metadata,
                'payment_intent_data' => ['metadata' => $metadata],
                'line_items' => [[
                    'quantity' => 1,
                    'price_data' => [
                        'currency' => $stripeCurrency,
                        'unit_amount' => $stripeAmount,
                        'product_data' => ['name' => $plan->name],
                    ],
                ]],
            ]);

            $payment->update(['gateway_session_id' => $session->id]);

            return ['payment' => $payment->fresh(), 'checkout_url' => $session->url, 'gateway' => 'stripe'];
        } catch (\Stripe\Exception\ApiErrorException $exception) {
            $payment->update(['status' => 'failed']);
            report($exception);
            throw new PaymentGatewayException('The payment checkout could not be started.');
        } catch (Throwable $exception) {
            $payment->update(['status' => 'failed']);
            report($exception);
            throw new PaymentGatewayException('The payment checkout could not be started.');
        }
    }

    public function confirmDemo(Seeker|Company $payable, int $paymentId): Payment
    {
        if (! app()->environment(['local', 'testing']) || filled(config('services.stripe.secret'))) {
            abort(404);
        }

        $payment = $payable->payments()->whereKey($paymentId)->with('plan')->firstOrFail();
        if ($payment->gateway !== 'demo' || $payment->status !== 'pending') {
            abort(409, 'Only pending demo payments can be confirmed.');
        }

        return $this->markPaid($payment);
    }

    public function verifyCheckoutSession(Seeker|Company $payable, string $sessionId): void
    {
        $payment = $payable->payments()->where('gateway', 'stripe')
            ->where('gateway_session_id', $sessionId)->with('plan')->first();
        if (! $payment || $payment->status !== 'pending') {
            return;
        }

        $secret = trim((string) config('services.stripe.secret'));
        if ($secret === '') {
            return;
        }

        try {
            $session = (new StripeClient($secret))->checkout->sessions->retrieve($sessionId, []);
        } catch (Throwable $exception) {
            report($exception);

            return;
        }

        $expectedAmount = $this->stripeAmount($payment);
        $expectedCurrency = $this->stripeCurrency($payment);
        if (
            $session->id !== $sessionId
            || $session->mode !== 'payment'
            || $session->status !== 'complete'
            || $session->payment_status !== 'paid'
            || (string) $session->client_reference_id !== (string) $payment->id
            || (string) ($session->metadata->payment_id ?? '') !== (string) $payment->id
            || strtolower((string) $session->currency) !== $expectedCurrency
            || (int) $session->amount_total !== $expectedAmount
            || ! $this->interviewMetadataMatches($payment, $session, $expectedAmount)
        ) {
            return;
        }

        $this->markPaid($payment);
    }

    public function verifyAndProcessWebhook(string $payload, string $signature): bool
    {
        $secret = (string) config('services.stripe.webhook_secret');
        if ($secret === '') {
            throw new PaymentGatewayException('Stripe webhook verification is not configured.');
        }

        try {
            $event = Webhook::constructEvent($payload, $signature, $secret);
        } catch (Throwable $exception) {
            throw new PaymentGatewayException('Invalid Stripe webhook signature or payload.');
        }

        $failedEvents = ['checkout.session.async_payment_failed', 'checkout.session.expired'];
        $paidEvents = ['checkout.session.completed', 'checkout.session.async_payment_succeeded'];
        if (! in_array($event->type, [...$failedEvents, ...$paidEvents], true)) {
            return false;
        }

        $session = $event->data->object;
        $paymentId = $session->metadata->payment_id ?? $session->client_reference_id ?? null;
        if (! is_numeric($paymentId)) {
            throw new PaymentGatewayException('The completed Stripe session is missing a valid payment reference.');
        }

        $payment = Payment::query()->with('plan')->findOrFail((int) $paymentId);
        if (in_array($event->type, $failedEvents, true)) {
            if ($payment->gateway !== 'stripe' || $payment->gateway_session_id !== $session->id) {
                throw new PaymentGatewayException('The Stripe session does not match the pending payment.');
            }
            if ($payment->status === 'pending') {
                $payment->update(['status' => 'failed']);

                return true;
            }

            return false;
        }

        if (($session->payment_status ?? null) !== 'paid') {
            return false;
        }

        $expectedMinorAmount = $this->stripeAmount($payment);
        $expectedCurrency = $this->stripeCurrency($payment);
        if (
            $payment->gateway !== 'stripe'
            || $payment->gateway_session_id !== $session->id
            || $expectedCurrency !== strtolower((string) ($session->currency ?? ''))
            || $expectedMinorAmount !== (int) ($session->amount_total ?? -1)
            || ! $this->interviewMetadataMatches($payment, $session, $expectedMinorAmount)
        ) {
            throw new PaymentGatewayException('The Stripe session does not match the pending payment.');
        }

        $this->markPaid($payment);

        return true;
    }

    public function markPaid(Payment $payment): Payment
    {
        return DB::transaction(function () use ($payment): Payment {
            $locked = Payment::query()->with('plan', 'payable')->whereKey($payment->id)->lockForUpdate()->firstOrFail();
            if ($locked->status === 'paid') {
                return $locked;
            }
            if ($locked->status !== 'pending') {
                abort(409, 'Only pending payments can be completed.');
            }

            $payable = $locked->payable;
            if (! $payable instanceof Seeker && ! $payable instanceof Company) {
                throw new PaymentGatewayException('The payment account could not be resolved.');
            }
            if ($locked->plan->slug === 'student-interview-30-day') {
                if (! $payable instanceof Seeker || (float) $locked->amount !== 5.0
                    || (float) $locked->plan->price !== 5.0
                    || ! in_array($locked->currency, ['JOD', 'USD'], true)) {
                    throw new PaymentGatewayException('The student interview payment does not match its plan.');
                }
            }

            $now = now();
            if ($locked->plan->slug !== 'student-interview-30-day') {
                $start = $payable->plan === 'pro' && $payable->plan_expires_at?->isFuture()
                    ? $payable->plan_expires_at->copy()
                    : $now;
                $payable->forceFill([
                    'plan' => 'pro',
                    'plan_expires_at' => $start->addDays((int) $locked->plan->duration_days),
                ])->save();
            }

            $locked->forceFill(['status' => 'paid', 'paid_at' => $now])->save();

            return $locked->fresh(['plan', 'payable']);
        });
    }

    public function history(Seeker|Company $payable): LengthAwarePaginator
    {
        return $payable->payments()->with(['plan', 'payable'])->latest()->paginate(20);
    }

    public function adminPayments(array $filters = []): LengthAwarePaginator
    {
        return Payment::query()->with(['plan', 'payable'])
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->latest()->paginate($filters['per_page'] ?? 25);
    }

    public function paymentSummary(Payment $payment): array
    {
        $account = $payment->payable;
        $role = $account instanceof Company ? 'company' : ($account instanceof Seeker ? 'seeker' : null);
        $name = $account instanceof Company ? $account->company_name : ($account instanceof Seeker ? trim($account->{'first name'}.' '.$account->{'last name'}) : null);

        return [
            'id' => $payment->id,
            'payable' => ['role' => $role, 'id' => $payment->payable_id, 'name' => $name],
            'plan' => ['id' => $payment->plan?->id, 'name' => $payment->plan?->name, 'slug' => $payment->plan?->slug],
            'amount' => $payment->amount,
            'currency' => $payment->currency,
            'gateway' => $payment->gateway,
            'mode' => $payment->gateway === 'demo' ? 'demo' : (str_starts_with($payment->gateway_session_id ?? '', 'cs_live_') ? 'live' : (str_starts_with($payment->gateway_session_id ?? '', 'cs_test_') ? 'test' : 'unknown')),
            'status' => $payment->status,
            'gateway_session_id' => $payment->gateway_session_id,
            'paid_at' => $payment->paid_at,
            'created_at' => $payment->created_at,
        ];
    }

    public function revenueTotals(bool $byGateway = true): array
    {
        // SUBSTR is portable across MySQL and SQLite and treats underscores literally.
        $mode = "CASE WHEN gateway = 'demo' THEN 'demo' WHEN SUBSTR(gateway_session_id, 1, 8) = 'cs_live_' THEN 'live' WHEN SUBSTR(gateway_session_id, 1, 8) = 'cs_test_' THEN 'test' ELSE 'unknown' END";

        $query = Payment::query()->where('status', 'paid')
            ->selectRaw('currency, '.$mode.' AS mode, SUM(amount) AS amount, COUNT(*) AS transactions')
            ->groupBy('currency')->groupByRaw($mode);
        if ($byGateway) {
            $query->addSelect('gateway')->groupBy('gateway');
        }

        return $query->orderBy('currency')->orderBy('mode')->get()->toArray();
    }

    public function paidTotalsByCurrency(): array
    {
        return Payment::query()->where('status', 'paid')
            ->selectRaw('currency, SUM(amount) AS amount, COUNT(*) AS transactions')
            ->groupBy('currency')->orderBy('currency')->get()->toArray();
    }

    public function platformRevenue(): array
    {
        $course = app(CoursePaymentService::class)->totals();
        $promotions = app(FeaturedPromotionService::class)->totals();
        $totals = $this->paidTotalsByCurrency();
        $legacyJod = 0;
        $legacyJodCount = 0;
        $jodFound = false;

        foreach ($totals as &$total) {
            if ($total['currency'] !== 'JOD') {
                continue;
            }

            $legacyJod = (int) round((float) $total['amount'] * 1000);
            $legacyJodCount = (int) $total['transactions'];
            $jodFound = true;
            $courseMinor = (int) round((float) $course['platform_share'] * 1000);
            $promotionMinor = (int) round((float) $promotions['amount'] * 1000);
            $total['amount'] = number_format(($legacyJod + $courseMinor + $promotionMinor) / 1000, 3, '.', '');
            $total['transactions'] += $course['paid_enrollments'] + $promotions['purchases'];
        }
        unset($total);

        if (! $jodFound && ($course['paid_enrollments'] > 0 || $promotions['purchases'] > 0)) {
            $totals[] = [
                'currency' => 'JOD',
                'amount' => number_format((float) $course['platform_share'] + (float) $promotions['amount'], 3, '.', ''),
                'transactions' => $course['paid_enrollments'] + $promotions['purchases'],
            ];
            usort($totals, fn ($first, $second) => strcmp($first['currency'], $second['currency']));
        }

        return [
            'totals' => $totals,
            'sources' => [
                ['source' => 'course_commission', 'amount' => $course['platform_share'], 'transactions' => $course['paid_enrollments'], 'currency' => 'JOD'],
                ['source' => 'featured_promotions', 'amount' => $promotions['amount'], 'transactions' => $promotions['purchases'], 'currency' => 'JOD'],
                ['source' => 'legacy_payments', 'amount' => number_format($legacyJod / 1000, 3, '.', ''), 'transactions' => $legacyJodCount, 'currency' => 'JOD'],
            ],
            'featured_promotions' => $promotions,
        ];
    }

    private function minorAmount(string|float|int $amount, string $currency): int
    {
        $multiplier = strtoupper($currency) === 'JOD' ? 1000 : 100;

        return (int) round(((float) $amount) * $multiplier);
    }

    private function jodToUsdCents(int $jodMinor): int
    {
        return (int) round($jodMinor * self::USD_CENTS_PER_JOD / 1000);
    }

    private function stripeAmount(Payment $payment): int
    {
        $minor = $this->minorAmount($payment->amount, $payment->currency);
        if ($payment->plan->slug === 'student-interview-30-day' && $payment->currency === 'JOD') {
            return $this->jodToUsdCents($minor);
        }

        return $minor;
    }

    private function stripeCurrency(Payment $payment): string
    {
        if ($payment->plan->slug === 'student-interview-30-day' && $payment->currency === 'JOD') {
            return 'usd';
        }

        return strtolower($payment->currency);
    }

    private function interviewMetadataMatches(Payment $payment, object $session, int $usdCents): bool
    {
        if ($payment->plan->slug !== 'student-interview-30-day' || $payment->currency !== 'JOD') {
            return true;
        }

        return (string) ($session->metadata->display_amount ?? '') === number_format((float) $payment->amount, 2, '.', '')
            && ($session->metadata->display_currency ?? '') === 'JOD'
            && (string) ($session->metadata->charged_amount_cents ?? '') === (string) $usdCents
            && ($session->metadata->charged_currency ?? '') === 'USD'
            && (string) ($session->metadata->payment_id ?? '') === (string) $payment->id
            && (string) ($session->client_reference_id ?? '') === (string) $payment->id
            && ($session->mode ?? '') === 'payment'
            && ($session->status ?? '') === 'complete';
    }
}
