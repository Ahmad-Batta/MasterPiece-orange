<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Company;
use App\Models\Seeker;
use App\Services\EmailOtpService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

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

    public function changeEmail(Request $request): JsonResponse
    {
        $account = $request->user();
        if ($this->otp->isVerified($account)) {
            return response()->json([
                'status' => 'error',
                'code' => 'EMAIL_ALREADY_VERIFIED',
                'message' => 'This email is already verified.',
                'errors' => [],
            ], 403);
        }

        if (is_string($request->input('email'))) {
            $request->merge(['email' => mb_strtolower(trim($request->input('email')))]);
        }

        $rules = ['required', 'email', 'max:255'];
        foreach ([Admin::class, Seeker::class, Company::class] as $modelClass) {
            $model = new $modelClass;
            $unique = Rule::unique($model->getTable(), 'email');
            if ($account instanceof $modelClass) {
                $unique->ignore($account->getKey(), $account->getKeyName());
            }
            $rules[] = $unique;
        }
        $data = $request->validate([
            'email' => $rules,
            'locale' => ['sometimes', Rule::in(['en', 'ar'])],
        ]);

        if (strcasecmp((string) $account->email, $data['email']) === 0) {
            throw ValidationException::withMessages(['email' => ['Enter a different email address.']]);
        }

        $this->otp->invalidate($account);
        $account->email = $data['email'];
        $account->save();
        $this->otp->invalidate($account);
        $this->otp->markPending($account);
        $this->otp->resetSendCooldown($account);
        $result = $this->otp->send($account, $data['locale'] ?? 'en', $request->ip());

        if (isset($result['error'])) {
            return response()->json([
                'status' => 'error',
                'code' => $result['error'],
                'message' => 'Email changed, but the verification code could not be sent right now.',
                'errors' => [],
                'retry_after' => $result['cooldown_seconds'] ?? null,
                'email' => $account->email,
            ], $result['status']);
        }

        return ApiResponse::success([
            'email' => $account->email,
            'email_verified' => false,
            'cooldown_seconds' => $result['cooldown_seconds'],
        ], 'Email changed and verification code sent.');
    }
}
