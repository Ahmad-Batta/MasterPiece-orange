<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;
use RuntimeException;

class GoogleOAuthExchange
{
    private const LIFETIME_SECONDS = 60;

    public function issue(string $role, int $accountId): string
    {
        $code = Str::random(64);
        $stored = Cache::put($this->key($code), [
            'role' => $role,
            'id' => $accountId,
        ], self::LIFETIME_SECONDS);

        if (! $stored) {
            throw new RuntimeException('Google login is temporarily unavailable.');
        }

        return $code;
    }

    public function consume(string $code): ?array
    {
        $key = $this->key($code);

        // Only the request that successfully removes the entry may start a session.
        $account = Cache::lock($key.':exchange', 5)->get(function () use ($key) {
            $account = Cache::get($key);
            if (! $account || ! Cache::forget($key)) {
                return null;
            }

            return $account;
        });

        return $account ?: null;
    }

    private function key(string $code): string
    {
        return 'google:exchange:'.hash('sha256', $code);
    }
}
