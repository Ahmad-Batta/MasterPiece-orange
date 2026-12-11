<?php

namespace App\Http\Resources;

use App\Support\CompanyMasterProfile;
use App\Services\EmailOtpService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CompanyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $stored = CompanyMasterProfile::read($this->culture);
        return [
            'id' => $this->company_id,
            'company_name' => $this->company_name,
            'email' => $this->email,
            'email_verified' => app(EmailOtpService::class)->isVerified($this->resource),
            'industry' => $this->industry,
            'provider_type' => $this->provider_type,
            'courses_commission_agreed_at' => $this->courses_commission_agreed_at,
            'about' => $this->description,
            'culture' => $stored['culture'],
            'master_profile' => $stored['master_profile'],
            'location' => $this->location,
            'website' => $this->website,
            'logo_url' => $this->logo_url,
            'image_url' => $this->logo_url,
            'has_verification_document' => $this->hasVerificationDocument(),
            'verification_status' => $this->verification_status,
            'profile_score' => (int) $this->profile_score,
            'plan' => $this->plan ?? 'free',
            'plan_expires_at' => $this->plan_expires_at,
            'free_ai_uses_remaining' => (int) $this->free_ai_uses_remaining,
        ];
    }
}
