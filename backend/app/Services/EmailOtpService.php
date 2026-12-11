<?php

namespace App\Services;

use App\Mail\EmailOtpMail;
use App\Models\Company;
use App\Models\Seeker;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Throwable;

class EmailOtpService
{
    private const CODE_TTL = 600;

    private function key(Model $account): string
    {
        $role = $account instanceof Company ? 'company' : 'seeker';

        return hash('sha256', $role.':'.$account->getKey().':'.mb_strtolower((string) $account->email));
    }

    private function pendingKey(Model $account): string
    {
        return 'email-otp:pending:'.($account instanceof Company ? 'company:' : 'seeker:').$account->getKey();
    }

    public function isVerified(Model $account): bool
    {
        if (! $account instanceof Seeker && ! $account instanceof Company) {
            return true;
        }
        if (! config('services.email_otp.enforce', true)) {
            return true;
        }
        if (Cache::has($this->pendingKey($account))) {
            return false;
        }

        $createdAt = $account instanceof Company ? $account->created_at : $account->{'created at'};
        $cutoff = config('services.email_otp.enforce_from');
        if ($createdAt && $cutoff && $createdAt->lt($cutoff)) {
            return true;
        }

        return Cache::has('email-otp:verified:'.$this->key($account));
    }

    public function markPending(Model $account): void
    {
        Cache::forever($this->pendingKey($account), true);
    }

    public function invalidate(Model $account): void
    {
        $key = $this->key($account);
        Cache::forget('email-otp:challenge:'.$key);
        Cache::forget('email-otp:verified:'.$key);
        RateLimiter::clear('email-otp:verify:'.$key);
    }

    public function resetSendCooldown(Model $account): void
    {
        RateLimiter::clear('email-otp:send:'.$this->key($account));
    }

    public function markVerified(Model $account): void
    {
        Cache::forever('email-otp:verified:'.$this->key($account), true);
        Cache::forget($this->pendingKey($account));
    }

    public function send(Model $account, string $locale, string $ip): array
    {
        if ($this->isVerified($account)) {
            return ['email_verified' => true, 'cooldown_seconds' => 0];
        }
        if (config('mail.default') !== 'smtp') {
            return ['error' => 'MAIL_NOT_CONFIGURED', 'status' => 503];
        }

        $key = $this->key($account);
        $cooldown = 'email-otp:send:'.$key;
        $quota = 'email-otp:send-quota:'.$key;
        $ipQuota = 'email-otp:ip:'.hash('sha256', $ip);
        if (RateLimiter::tooManyAttempts($cooldown, 1) || RateLimiter::tooManyAttempts($quota, 3) || RateLimiter::tooManyAttempts($ipQuota, 20)) {
            return ['error' => 'OTP_RATE_LIMITED', 'status' => 429, 'cooldown_seconds' => max(1, RateLimiter::availableIn($cooldown), RateLimiter::availableIn($quota), RateLimiter::availableIn($ipQuota))];
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        try {
            Mail::to($account->email)->send(new EmailOtpMail($code, $locale));
        } catch (Throwable) {
            return ['error' => 'MAIL_DELIVERY_FAILED', 'status' => 503];
        }

        Cache::put('email-otp:challenge:'.$key, [
            'hash' => Hash::make($code),
            'attempts' => 0,
            'expires_at' => now()->addSeconds(self::CODE_TTL)->timestamp,
        ], self::CODE_TTL);
        RateLimiter::hit($cooldown, 60);
        RateLimiter::hit($quota, self::CODE_TTL);
        RateLimiter::hit($ipQuota, self::CODE_TTL);

        return ['email_verified' => false, 'cooldown_seconds' => 60, 'expires_in_seconds' => self::CODE_TTL];
    }

    public function verify(Model $account, string $code): bool
    {
        if ($this->isVerified($account)) {
            return true;
        }

        $key = $this->key($account);
        $limitKey = 'email-otp:verify:'.$key;
        if (RateLimiter::tooManyAttempts($limitKey, 10)) {
            throw ValidationException::withMessages(['code' => ['Too many attempts. Request a new code later.']]);
        }
        RateLimiter::hit($limitKey, self::CODE_TTL);

        $challengeKey = 'email-otp:challenge:'.$key;
        $challenge = Cache::get($challengeKey);
        if (! is_array($challenge) || ($challenge['expires_at'] ?? 0) <= now()->timestamp || ($challenge['attempts'] ?? 0) >= 5) {
            throw ValidationException::withMessages(['code' => ['The code has expired. Request a new one.']]);
        }
        if (! Hash::check($code, $challenge['hash'])) {
            $challenge['attempts']++;
            if ($challenge['attempts'] >= 5) {
                Cache::forget($challengeKey);
            } else {
                Cache::put($challengeKey, $challenge, max(1, $challenge['expires_at'] - now()->timestamp));
            }
            throw ValidationException::withMessages(['code' => ['The code is incorrect.']]);
        }

        Cache::forget($challengeKey);
        $this->markVerified($account);

        return true;
    }
}
