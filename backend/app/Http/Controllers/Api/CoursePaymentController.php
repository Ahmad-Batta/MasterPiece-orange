<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\PaymentGatewayException;
use App\Http\Controllers\Controller;
use App\Services\CoursePaymentService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CoursePaymentController extends Controller
{
    public function __construct(private readonly CoursePaymentService $payments) {}

    public function checkout(Request $request, int $id): JsonResponse
    {
        try {
            $checkout = $this->payments->checkout($request->user(), $id);
        } catch (PaymentGatewayException $exception) {
            return ApiResponse::error($exception->getMessage(), ['checkout' => [$exception->getMessage()]], 502);
        }

        return ApiResponse::success($checkout, 'Course checkout created.', 201);
    }

    public function status(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['session_id' => ['sometimes', 'string', 'max:255']]);
        try {
            $payment = $this->payments->status($request->user(), $id, $data['session_id'] ?? null);
        } catch (PaymentGatewayException $exception) {
            return ApiResponse::error($exception->getMessage(), ['checkout' => [$exception->getMessage()]], 502);
        }

        return ApiResponse::success([
            'status' => $payment?->status ?? 'unpaid',
            'payment_id' => $payment?->id,
            'application_id' => $payment?->application_id,
            'gross_amount' => $payment?->gross_amount,
            'currency' => $payment?->currency ?? 'JOD',
            'paid_at' => $payment?->paid_at,
        ]);
    }
}
