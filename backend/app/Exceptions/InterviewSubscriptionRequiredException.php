<?php

namespace App\Exceptions;

use Illuminate\Http\JsonResponse;
use RuntimeException;

class InterviewSubscriptionRequiredException extends RuntimeException
{
    public function __construct(public readonly ?int $planId)
    {
        parent::__construct('Your free interview session is finished. A 30-day student pass is required.');
    }

    public function render(): JsonResponse
    {
        return response()->json([
            'status' => 'error',
            'code' => 'SUBSCRIPTION_REQUIRED',
            'message' => $this->getMessage(),
            'price_monthly' => 5,
            'currency' => 'USD',
            'free_uses_remaining' => 0,
            'auto_renew' => false,
            'billing_period_days' => 30,
            'checkout_target' => '/api/payments/checkout',
            'plan_id' => $this->planId,
            'errors' => ['interview_prep' => [$this->getMessage()]],
        ], 402);
    }
}
