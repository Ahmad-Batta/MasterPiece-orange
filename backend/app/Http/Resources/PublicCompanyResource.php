<?php

namespace App\Http\Resources;

use App\Support\CompanyMasterProfile;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PublicCompanyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $saved = CompanyMasterProfile::read($this->culture);
        $details = $saved['master_profile'];

        return [
            'id' => $this->company_id,
            'name' => $this->company_name,
            'image_url' => $this->logo_url,
            'verification_status' => $this->verification_status,
            'provider_type' => $this->provider_type,
            'overview' => $this->description,
            'specialization' => $this->industry,
            'domains' => is_array($details['tools'] ?? null) ? array_values($details['tools']) : [],
            'location' => $this->location,
            'governorate' => $details['headquarters_country'] ?? null,
            'area' => $details['headquarters_city'] ?? null,
            'mode' => $details['work_mode'] ?? null,
            'highlights' => is_array($details['benefits'] ?? null) ? array_values($details['benefits']) : [],
            'website' => $this->website,
        ];
    }
}
