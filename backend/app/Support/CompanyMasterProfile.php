<?php

namespace App\Support;

class CompanyMasterProfile
{
    public static function read(?string $value): array
    {
        $decoded = json_decode($value ?? '', true);
        if (is_array($decoded) && ($decoded['_careerhub_master_profile'] ?? null) === 1) {
            return [
                'culture' => is_string($decoded['culture'] ?? null) ? $decoded['culture'] : '',
                'master_profile' => is_array($decoded['master_profile'] ?? null) ? $decoded['master_profile'] : [],
            ];
        }

        return ['culture' => $value ?? '', 'master_profile' => []];
    }

    public static function encode(array $data): string
    {
        return json_encode([
            '_careerhub_master_profile' => 1,
            'culture' => $data['culture'] ?? '',
            'master_profile' => $data['master_profile'] ?? [],
        ], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }
}
