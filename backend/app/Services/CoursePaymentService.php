<?php

namespace App\Services;

use App\Exceptions\PaymentGatewayException;
use App\Models\Application;
use App\Models\CoursePayment;
use App\Models\JobPost;
use App\Models\Seeker;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Stripe\Exception\ApiErrorException;
use Stripe\StripeClient;
use Stripe\Webhook;
use Throwable;

class CoursePaymentService
{
    private const USD_CENTS_PER_JOD = 141;

    public function checkout(Seeker $student, int $postId): array
    {
        // Reserve the price under the same lock as an edit. Contact Stripe after releasing it.
        [$post, $payment] = DB::transaction(function () use ($student, $postId): array {
            $post = JobPost::query()->with('company')->lockForUpdate()->findOrFail($postId);

            return [$post, $this->reservePayment($student, $post)];
        });
        if ($payment->checkout_url) {
            return $this->checkoutResponse($payment);
        }

        $secret = trim((string) config('services.stripe.secret'));
        $grossMinor = (int) round(((float) $payment->gross_amount) * 1000);
        $usdCents = $this->usdCents($grossMinor);

        try {
            $frontend = rtrim((string) config('services.frontend_url'), '/');
            $metadata = [
                'purpose' => 'course_payment',
                'course_payment_id' => (string) $payment->id,
                'display_amount' => $payment->gross_amount,
                'display_currency' => 'JOD',
                'charged_amount_cents' => (string) $usdCents,
                'charged_currency' => 'USD',
            ];
            $session = (new StripeClient($secret))->checkout->sessions->create([
                'mode' => 'payment',
                'allowed_payment_method_types' => ['card'],
                'success_url' => $frontend.'/seeker/opportunities/'.$postId.'?course_payment_id='.$payment->id.'&session_id={CHECKOUT_SESSION_ID}',
                'cancel_url' => $frontend.'/seeker/opportunities/'.$postId.'?course_cancelled=1',
                'customer_email' => $student->email,
                'client_reference_id' => (string) $payment->id,
                'metadata' => $metadata,
                'payment_intent_data' => ['metadata' => $metadata],
                'line_items' => [[
                    'quantity' => 1,
                    'price_data' => [
                        'currency' => 'usd',
                        'unit_amount' => $usdCents,
                        'product_data' => ['name' => $post->title],
                    ],
                ]],
            ]);
            $payment->update(['stripe_session_id' => $session->id, 'checkout_url' => $session->url]);

            return $this->checkoutResponse($payment);
        } catch (ApiErrorException $exception) {
            $payment->update(['status' => 'failed']);
            report($exception);
            throw new PaymentGatewayException('Course card payment could not be started.');
        } catch (Throwable $exception) {
            $payment->update(['status' => 'failed']);
            report($exception);
            throw new PaymentGatewayException('Stripe course checkout could not be started.');
        }
    }

    private function reservePayment(Seeker $student, JobPost $post): CoursePayment
    {
        $postId = $post->post_id;
        if ($post->post_type !== 'course' || $post->status !== 'active'
            || $post->company?->provider_type !== 'course_provider'
            || $post->company?->verification_status !== 'verified'
            || ! $post->company?->is_active) {
            throw ValidationException::withMessages(['course' => 'This course is not available for enrollment.']);
        }
        if ((float) $post->course_fee_amount <= 0 || $post->course_fee_currency !== 'JOD') {
            throw ValidationException::withMessages(['course' => 'Paid course checkout requires a JOD course fee.']);
        }
        if (Application::query()->where('seeker_id', $student->seeker_id)->where('job_post_id', $postId)->exists()) {
            throw ValidationException::withMessages(['course' => 'You are already enrolled in this course.']);
        }

        $secret = trim((string) config('services.stripe.secret'));
        if (! str_starts_with($secret, 'sk_test_') || blank(config('services.stripe.key'))
            || blank(config('services.stripe.webhook_secret'))) {
            throw new PaymentGatewayException('Course card payment is not configured.');
        }

        $grossMinor = (int) round(((float) $post->course_fee_amount) * 1000);
        $platformMinor = (int) round($grossMinor * 0.20);
        $companyMinor = $grossMinor - $platformMinor;
        $amounts = [
            'company_id' => $post->company_id,
            'gross_amount' => number_format($grossMinor / 1000, 3, '.', ''),
            'platform_share' => number_format($platformMinor / 1000, 3, '.', ''),
            'company_share' => number_format($companyMinor / 1000, 3, '.', ''),
            'currency' => 'JOD',
        ];

        $payment = CoursePayment::query()->firstOrNew([
            'seeker_id' => $student->seeker_id, 'job_post_id' => $postId,
        ]);
        if ($payment->status === 'paid') {
            throw ValidationException::withMessages(['course' => 'You have already paid for this course.']);
        }
        if ($payment->status === 'pending') {
            if ($payment->checkout_url) {
                return $payment;
            }
            throw new PaymentGatewayException('A course checkout is already in progress.');
        }

        $payment->fill($amounts + [
            'status' => 'pending',
            'stripe_session_id' => null,
            'checkout_url' => null,
        ])->save();

        return $payment;
    }

    public function status(Seeker $student, int $postId, ?string $sessionId): ?CoursePayment
    {
        $payment = CoursePayment::query()->where('seeker_id', $student->seeker_id)
            ->where('job_post_id', $postId)->first();
        if (! $payment || ! $sessionId || $payment->status !== 'pending') {
            return $payment;
        }
        if ($payment->stripe_session_id !== $sessionId) {
            throw new PaymentGatewayException('This Stripe session does not belong to the course payment.');
        }

        try {
            $session = (new StripeClient((string) config('services.stripe.secret')))->checkout->sessions->retrieve($sessionId, []);
        } catch (ApiErrorException $exception) {
            report($exception);
            throw new PaymentGatewayException('The course payment could not be verified.');
        } catch (Throwable $exception) {
            report($exception);
            throw new PaymentGatewayException('The course payment could not be verified.');
        }

        if ($this->sessionMatches($payment, $session)) {
            $this->markPaid($payment);
        }

        return $payment->fresh();
    }

    public function processWebhook(string $payload, string $signature): ?bool
    {
        try {
            $event = Webhook::constructEvent($payload, $signature, (string) config('services.stripe.webhook_secret'));
        } catch (Throwable $exception) {
            throw new PaymentGatewayException('Invalid Stripe webhook signature or payload.');
        }

        $session = $event->data->object;
        if (($session->metadata->purpose ?? null) !== 'course_payment') {
            return null;
        }

        $payment = CoursePayment::query()->findOrFail((int) ($session->metadata->course_payment_id ?? 0));
        if ($payment->stripe_session_id !== $session->id) {
            throw new PaymentGatewayException('The Stripe session does not match this course payment.');
        }
        if (in_array($event->type, ['checkout.session.expired', 'checkout.session.async_payment_failed'], true)) {
            if ($payment->status === 'pending') {
                $payment->update(['status' => 'failed']);

                return true;
            }

            return false;
        }
        if (! in_array($event->type, ['checkout.session.completed', 'checkout.session.async_payment_succeeded'], true)) {
            return false;
        }
        if (! $this->sessionMatches($payment, $session)) {
            throw new PaymentGatewayException('The Stripe amount, currency, or payment status does not match this course payment.');
        }

        $this->markPaid($payment);

        return true;
    }

    public function totals(?int $companyId = null): array
    {
        $payments = CoursePayment::query()->where('status', 'paid');
        if ($companyId !== null) {
            $payments->where('company_id', $companyId);
        }

        $totals = $payments->selectRaw('SUM(gross_amount) AS gross_amount, SUM(platform_share) AS platform_share, SUM(company_share) AS company_share, COUNT(*) AS paid_enrollments')->first();

        return [
            'gross_amount' => number_format((float) $totals->gross_amount, 3, '.', ''),
            'platform_share' => number_format((float) $totals->platform_share, 3, '.', ''),
            'company_share' => number_format((float) $totals->company_share, 3, '.', ''),
            'paid_enrollments' => (int) $totals->paid_enrollments,
            'currency' => 'JOD',
        ];
    }

    private function checkoutResponse(CoursePayment $payment): array
    {
        return [
            'payment_id' => $payment->id,
            'checkout_url' => $payment->checkout_url,
            'gross_amount' => $payment->gross_amount,
            'currency' => $payment->currency,
            'status' => $payment->status,
        ];
    }

    private function sessionMatches(CoursePayment $payment, object $session): bool
    {
        $grossMinor = (int) round(((float) $payment->gross_amount) * 1000);
        $expectedUsdCents = $this->usdCents($grossMinor);

        return $session->id === $payment->stripe_session_id
            && str_starts_with((string) $session->id, 'cs_test_')
            && $session->mode === 'payment'
            && $session->status === 'complete'
            && $session->payment_status === 'paid'
            && (string) $session->client_reference_id === (string) $payment->id
            && (string) ($session->metadata->course_payment_id ?? '') === (string) $payment->id
            && ($session->metadata->purpose ?? '') === 'course_payment'
            && strtolower((string) $session->currency) === 'usd'
            && (int) $session->amount_total === $expectedUsdCents
            && (string) ($session->metadata->display_amount ?? '') === $payment->gross_amount
            && ($session->metadata->display_currency ?? '') === 'JOD'
            && (string) ($session->metadata->charged_amount_cents ?? '') === (string) $expectedUsdCents
            && ($session->metadata->charged_currency ?? '') === 'USD'
            && $payment->currency === 'JOD';
    }

    private function usdCents(int $jodMinor): int
    {
        return (int) round($jodMinor * self::USD_CENTS_PER_JOD / 1000);
    }

    private function markPaid(CoursePayment $payment): void
    {
        DB::transaction(function () use ($payment): void {
            $locked = CoursePayment::query()->whereKey($payment->id)->lockForUpdate()->firstOrFail();
            if ($locked->status === 'paid') {
                return;
            }
            if ($locked->status !== 'pending') {
                throw new PaymentGatewayException('Only a pending course payment can be completed.');
            }

            $post = JobPost::query()->whereKey($locked->job_post_id)->firstOrFail();
            if ($post->post_type !== 'course' || $post->company_id !== $locked->company_id) {
                throw new PaymentGatewayException('The paid course no longer matches this payment.');
            }
            $application = Application::query()->where('seeker_id', $locked->seeker_id)
                ->where('job_post_id', $post->post_id)->first();
            if (! $application) {
                $job = app(JobService::class)->ensureStandardJob($post);
                $application = Application::query()->create([
                    'seeker_id' => $locked->seeker_id,
                    'job_id' => $job->job_id,
                    'job_post_id' => $post->post_id,
                    'status' => 'Applied',
                    'applied_at' => now(),
                ]);
            }

            $locked->update([
                'status' => 'paid',
                'paid_at' => now(),
                'application_id' => $application->application_id,
            ]);
            app(NotificationService::class)->courseEnrolled($application, $post);
        });
    }
}
