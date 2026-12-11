<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\PaymentGatewayException;
use App\Http\Controllers\Controller;
use App\Services\FeaturedPromotionService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FeaturedPromotionController extends Controller
{
    public function __construct(private readonly FeaturedPromotionService $promotions) {}

    public function checkout(Request $request): JsonResponse
    {
        try {
            $checkout = $this->promotions->checkout($request->user());
        } catch (PaymentGatewayException $exception) {
            return ApiResponse::error($exception->getMessage(), ['checkout' => [$exception->getMessage()]], 502);
        }

        return ApiResponse::success($checkout, 'Featured checkout created.', 201);
    }

    public function credits(Request $request): JsonResponse
    {
        $company = $request->user();
        return ApiResponse::success([
            'remaining_credits' => $this->promotions->credits($company),
            'can_buy' => (bool) $company->is_active && $company->verification_status === 'verified',
        ]);
    }

    public function feature(Request $request, int $id): JsonResponse
    {
        $remaining = $this->promotions->feature($request->user(), $id);
        if ($remaining === null) {
            return ApiResponse::error('No featured credits remain.', ['credits' => ['FEATURE_CREDITS_EXHAUSTED']], 402);
        }

        return ApiResponse::success(['is_featured' => true, 'remaining_credits' => $remaining]);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['session_id' => ['sometimes', 'string', 'max:255']]);

        try {
            $promotion = $this->promotions->checkReturn($request->user(), $id, $data['session_id'] ?? null);
        } catch (PaymentGatewayException $exception) {
            return ApiResponse::error($exception->getMessage(), ['checkout' => [$exception->getMessage()]], 502);
        }

        return ApiResponse::success([
            'id' => $promotion->id,
            'post_ids' => $promotion->post_ids,
            'amount' => $promotion->amount,
            'currency' => $promotion->currency,
            'status' => $promotion->status,
            'remaining_credits' => $this->promotions->credits($request->user()),
        ]);
    }
}
