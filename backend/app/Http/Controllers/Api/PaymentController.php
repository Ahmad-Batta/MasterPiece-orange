<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\PaymentGatewayException;
use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Seeker;
use App\Services\PaymentService;
use App\Services\FeaturedPromotionService;
use App\Services\CoursePaymentService;
use App\Services\InterviewAccessService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Throwable;

class PaymentController extends Controller
{
    public function __construct(
        private readonly PaymentService $paymentService,
        private readonly InterviewAccessService $interviewAccess,
    ) {}

    public function plans(Request $request): JsonResponse
    {
        $data = $request->validate(['role' => ['required', Rule::in(['seeker', 'company'])]]);
        $plans = Plan::query()->where('is_active', true)->where('target_role', $data['role'])
            ->when($data['role'] === 'seeker', fn ($query) => $query->where('slug', 'student-interview-30-day'))
            ->orderBy('price')->get(['id', 'name', 'slug', 'target_role', 'price', 'currency', 'duration_days', 'features']);

        return ApiResponse::success(['items' => $plans]);
    }

    public function checkout(Request $request): JsonResponse
    {
        $data = $request->validate(['plan_id' => ['required', 'integer', 'exists:plans,id']]);
        $payable = $request->user();
        abort_unless($payable instanceof Seeker || $payable instanceof Company, 403);
        $role = $payable instanceof Company ? 'company' : 'seeker';
        $plan = Plan::query()->where('is_active', true)->where('target_role', $role)->findOrFail($data['plan_id']);
        if ($role === 'seeker' && $plan->slug !== 'student-interview-30-day') {
            abort(404);
        }

        if ($plan->slug === 'student-interview-30-day' && $this->interviewAccess->status($payable)['access_active']) {
            return ApiResponse::error('Your interview pass is already active.', ['plan_id' => ['Renew after the current pass ends.']], 409);
        }

        try {
            $checkout = $this->paymentService->checkout($payable, $plan);
        } catch (PaymentGatewayException $exception) {
            $code = 'CHECKOUT_UNAVAILABLE';
            if (str_contains($exception->getMessage(), 'webhook secret is missing')) {
                $code = 'STRIPE_WEBHOOK_MISSING';
            } elseif (str_contains($exception->getMessage(), 'key is missing')) {
                $code = 'STRIPE_KEY_MISSING';
            }
            return ApiResponse::error($exception->getMessage(), ['checkout' => [$code]], 502);
        }

        /** @var Payment $payment */
        $payment = $checkout['payment'];

        return ApiResponse::success([
            'payment_id' => $payment->id,
            'status' => $payment->status,
            'gateway' => $checkout['gateway'],
            'checkout_url' => $checkout['checkout_url'],
            'publishable_key' => $checkout['gateway'] === 'stripe' ? config('services.stripe.key') : null,
        ], 'Checkout created.', 201);
    }

    public function demoCheckout(int $paymentId): JsonResponse
    {
        $payment = Payment::query()->with('plan')->findOrFail($paymentId);
        abort_unless($payment->gateway === 'demo' && $payment->status === 'pending', 404);

        return ApiResponse::success([
            'payment_id' => $payment->id,
            'plan' => ['name' => $payment->plan->name, 'price' => $payment->amount, 'currency' => $payment->currency],
            'confirm_method' => 'POST',
            'confirm_url' => route('api.payments.demo.confirm', $payment->id),
        ]);
    }

    public function confirmDemo(Request $request, int $paymentId): JsonResponse
    {
        $payable = $request->user();
        abort_unless($payable instanceof Seeker || $payable instanceof Company, 403);
        $payment = $this->paymentService->confirmDemo($payable, $paymentId);

        if ($payment->plan->slug === 'student-interview-30-day') {
            return ApiResponse::success([
                'payment_id' => $payment->id,
                'status' => $payment->status,
                'interview_prep' => $this->interviewAccess->status($payable),
            ], 'Interview practice access activated for 30 days.');
        }

        return ApiResponse::success([
            'payment_id' => $payment->id,
            'status' => $payment->status,
            'plan' => $payable->fresh()->plan,
            'plan_expires_at' => $payable->fresh()->plan_expires_at,
        ], 'Demo payment confirmed and Pro access activated.');
    }

    public function history(Request $request): JsonResponse
    {
        $data = $request->validate(['session_id' => ['sometimes', 'string', 'max:255']]);
        $payable = $request->user();
        abort_unless($payable instanceof Seeker || $payable instanceof Company, 403);
        if (isset($data['session_id'])) {
            $this->paymentService->verifyCheckoutSession($payable, $data['session_id']);
        }
        $payments = $this->paymentService->history($payable);

        return ApiResponse::success([
            'items' => $payments->getCollection()->map(fn (Payment $payment) => $this->paymentService->paymentSummary($payment))->all(),
            'pagination' => ['current_page' => $payments->currentPage(), 'last_page' => $payments->lastPage(), 'per_page' => $payments->perPage(), 'total' => $payments->total()],
        ]);
    }

    public function webhook(Request $request): JsonResponse
    {
        try {
            $payload = $request->getContent();
            $signature = (string) $request->header('Stripe-Signature');
            $processed = app(CoursePaymentService::class)->processWebhook($payload, $signature);
            if ($processed === null) {
                $processed = app(FeaturedPromotionService::class)->processWebhook($payload, $signature);
            }
            if ($processed === null) {
                $processed = $this->paymentService->verifyAndProcessWebhook($payload, $signature);
            }
        } catch (PaymentGatewayException $exception) {
            return ApiResponse::error($exception->getMessage(), ['webhook' => ['Webhook verification or processing failed.']], 400);
        } catch (Throwable $exception) {
            report($exception);

            return ApiResponse::error('The webhook event could not be processed.', ['webhook' => ['Payment was not changed.']], 400);
        }

        return ApiResponse::success(['processed' => $processed], $processed ? 'Payment confirmed.' : 'Webhook event acknowledged.');
    }

    public function adminIndex(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'status' => ['sometimes', Rule::in(['pending', 'paid', 'failed'])],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);
        $payments = $this->paymentService->adminPayments($filters);
        $platformRevenue = $this->paymentService->platformRevenue();

        return ApiResponse::success([
            'totals' => $platformRevenue['totals'],
            'revenue_sources' => $platformRevenue['sources'],
            'featured_promotions' => $platformRevenue['featured_promotions'],
            'course_revenue' => app(CoursePaymentService::class)->totals(),
            'items' => $payments->getCollection()->map(function (Payment $payment): array {
                $item = $this->paymentService->paymentSummary($payment);
                $item['payable']['provider_type'] = $payment->payable instanceof Company
                    ? $payment->payable->provider_type : null;

                return $item;
            })->all(),
            'pagination' => ['current_page' => $payments->currentPage(), 'last_page' => $payments->lastPage(), 'per_page' => $payments->perPage(), 'total' => $payments->total()],
        ]);
    }
}
