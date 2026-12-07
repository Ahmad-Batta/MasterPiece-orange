<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class JobPostResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $job = $this->job;
        $skills = json_decode($job?->required_skills ?? '[]', true);
        $providerType = null;
        if ($this->post_type === 'internship') {
            $providerType = 'internship_provider';
        } elseif ($this->post_type === 'course') {
            $providerType = 'course_provider';
        }

        return [
            'id' => $this->post_id,
            'job_id' => $this->job_id,
            'title' => $this->title,
            'description' => $this->content,
            'location' => $this->location ?? $job?->location ?? $this->company?->location,
            'job_type' => $job?->job_type,
            'category_id' => $this->category_id ?? $job?->category_id,
            'category' => $this->category?->category_name ?? $job?->category?->category_name,
            'required_skills' => is_array($skills) ? $skills : [],
            'experience_level' => $this->experience_level,
            'salary_min' => $this->salary_min,
            'salary_max' => $this->salary_max,
            'status' => $this->status,
            'provider_type' => $providerType,
            'target_major_codes' => $this->target_major_codes ?? [],
            'target_career_path_slugs' => $this->target_career_path_slugs ?? [],
            'internship_details' => $this->internship_details,
            'internship_duration_weeks' => $this->internship_duration_weeks,
            'is_university_requirement' => (bool) $this->is_university_requirement,
            'course_details' => $this->course_details,
            'course_fee_amount' => $this->course_fee_amount,
            'course_fee_currency' => $this->course_fee_currency,
            'company' => $this->whenLoaded('company', fn () => [
                'id' => $this->company?->company_id,
                'name' => $this->company?->company_name,
                'image_url' => $this->company?->logo_url,
                'verification_status' => $this->company?->verification_status,
                'location' => $this->company?->location,
            ]),
            'created_at' => $this->created_at,
        ];
    }
}
