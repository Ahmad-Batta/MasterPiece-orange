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
        $data = $request->validate([
            'post_ids' => ['required', 'array', 'min:1', 'max:5'],
            'post_ids.*' => ['required', 'integer', 'distinct'],
        ]);

        try {
            $checkout = $this->promotions->checkout($request->user(), $data['post_ids']);
        } catch (PaymentGatewayException $exception) {
            return ApiResponse::error($exception->getMessage(), ['checkout' => [$exception->getMessage()]], 502);
        }

        return ApiResponse::success($checkout, 'Featured checkout created.', 201);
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
        ]);
    }
}
