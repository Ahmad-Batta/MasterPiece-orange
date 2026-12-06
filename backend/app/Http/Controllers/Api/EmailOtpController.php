<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\EmailOtpService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class EmailOtpController extends Controller
{
    public function __construct(private readonly EmailOtpService $otp) {}

    public function send(Request $request): JsonResponse
    {
        $data = $request->validate(['locale' => ['sometimes', Rule::in(['en', 'ar'])]]);
        $result = $this->otp->send($request->user(), $data['locale'] ?? 'en', $request->ip());
        if (isset($result['error'])) {
            return response()->json([
                'status' => 'error', 'code' => $result['error'],
                'message' => 'The verification email could not be sent right now.',
                'errors' => [], 'retry_after' => $result['cooldown_seconds'] ?? null,
            ], $result['status']);
        }

        return ApiResponse::success($result, 'Verification email sent.');
    }

    public function verify(Request $request): JsonResponse
    {
        $data = $request->validate(['code' => ['required', 'regex:/^\d{6}$/']]);
        $this->otp->verify($request->user(), $data['code']);

        return ApiResponse::success(['email_verified' => true], 'Email verified successfully.');
    }
}
