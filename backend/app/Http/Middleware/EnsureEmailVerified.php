<?php

namespace App\Http\Middleware;

use App\Services\EmailOtpService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureEmailVerified
{
    public function __construct(private readonly EmailOtpService $otp) {}

    public function handle(Request $request, Closure $next): Response
    {
        if (! $this->otp->isVerified($request->user())) {
            return response()->json([
                'status' => 'error', 'code' => 'EMAIL_NOT_VERIFIED',
                'message' => 'Verify your email to continue.', 'errors' => [],
            ], 403);
        }

        return $next($request);
    }
}
