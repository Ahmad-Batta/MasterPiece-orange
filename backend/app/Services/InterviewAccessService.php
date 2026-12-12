<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\Plan;
use App\Models\Seeker;
use Illuminate\Support\Facades\DB;

class InterviewAccessService
{
    public function plan(): ?Plan
    {
        return Plan::query()->where('slug', 'student-interview-30-day')->where('is_active', true)->first();
    }

    public function status(Seeker $student): array
    {
        $payment = $this->latestPaidPayment($student);
        $expiresAt = $payment?->paid_at?->copy()->addDays(30);

        return [
            'free_uses_remaining' => $student->free_interview_used ? 0 : 1,
            'access_active' => $expiresAt?->isFuture() ?? false,
            'access_expires_at' => $expiresAt?->toISOString(),
        ];
    }

    public function claimFreeOrUsePaid(Seeker $student): bool
    {
        return DB::transaction(function () use ($student): bool {
            $locked = Seeker::query()->whereKey($student->getKey())->lockForUpdate()->firstOrFail();
            if ($this->status($locked)['access_active']) {
                return true;
            }
            if ($locked->free_interview_used) {
                return false;
            }

            $locked->free_interview_used = true;
            $locked->save();
            $student->free_interview_used = true;

            return true;
        });
    }

    private function latestPaidPayment(Seeker $student): ?Payment
    {
        return $student->payments()->where('status', 'paid')
            ->where('amount', '5.00')->whereIn('currency', ['JOD', 'USD'])
            ->where('paid_at', '>=', now()->subDays(30))
            ->whereHas('plan', function ($query): void {
                $query->where('slug', 'student-interview-30-day')->where('price', '5.00');
            })
            ->orderByDesc('paid_at')->first();
    }
}
