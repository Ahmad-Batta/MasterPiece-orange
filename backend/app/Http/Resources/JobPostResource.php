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
        $location = $this->location;
        if ($location === null) {
            $location = $job?->location;
        }
        if ($location === null) {
            $location = $this->company?->location;
        }
        $categoryName = $this->category?->category_name;
        if ($categoryName === null) {
            $categoryName = $job?->category?->category_name;
        }

        return [
            'id' => $this->post_id,
            'job_id' => $this->job_id,
            'title' => $this->title,
            ...$this->opportunityMedia(),
            'description' => $this->content,
            'location' => $location,
            'job_type' => $job?->job_type,
            'category_id' => $this->category_id ?? $job?->category_id,
            'category' => $categoryName,
            'required_skills' => is_array($skills) ? $skills : [],
            'experience_level' => $this->experience_level,
            'salary_min' => $this->salary_min,
            'salary_max' => $this->salary_max,
            'status' => $this->status,
            'applicants_count' => $this->whenCounted('applications'),
            'is_featured' => (bool) $this->is_featured,
            'provider_type' => $providerType,
            'target_major_codes' => $this->target_major_codes ?? [],
            'target_career_path_slugs' => $this->target_career_path_slugs ?? [],
            'required_academic_course_codes' => $this->required_academic_course_codes ?? [],
            'internship_details' => $this->internship_details,
            'internship_duration_weeks' => $this->internship_duration_weeks,
            'is_university_requirement' => (bool) $this->is_university_requirement,
            'course_details' => $this->course_details,
            'course_fee_amount' => $this->course_fee_amount,
            'course_fee_currency' => $this->course_fee_currency,
            $this->mergeWhen($this->post_type === 'course' && isset($this->reviews_count), [
                'reviews_count' => (int) $this->reviews_count,
                'average_rating' => $this->average_rating === null ? null : round((float) $this->average_rating, 2),
            ]),
            'company' => $this->whenLoaded('company', fn () => new PublicCompanyResource($this->company)),
            'created_at' => $this->created_at,
        ];
    }
}
