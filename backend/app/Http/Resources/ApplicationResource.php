<?php

namespace App\Http\Resources;

use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ApplicationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $course = $this->resource->relationLoaded('jobPost') && $this->jobPost?->post_type === 'course';
        $scheduled = ! $course && $this->status === 'Interview Scheduled';

        return [
            'id' => $this->application_id,
            'status' => $this->status,
            'applied_at' => $this->applied_at,
            'interview_date' => $scheduled ? $this->interview_date : null,
            'interview_link' => $scheduled ? $this->interview_link : null,
            'company_notes' => $this->when($request->user() instanceof Company, $this->company_notes),
            'job' => $this->whenLoaded('jobPost', fn () => new JobPostResource($this->jobPost)),
            'candidate' => $this->whenLoaded('seeker', fn () => [
                'id' => $this->seeker?->seeker_id,
                'name' => trim(($this->seeker?->{'first name'} ?? '').' '.($this->seeker?->{'last name'} ?? '')),
                'email' => $this->seeker?->email,
                'major' => $this->seeker?->major,
                'headline' => $this->seeker?->headline,
                'city' => $this->seeker?->city ?? $this->seeker?->location,
                'image_url' => $this->seeker?->imageUrl(),
                'skills' => json_decode($this->seeker?->skills ?? '[]', true) ?: [],
            ]),
            'match_percentage' => $this->match_percentage,
            'match_score' => $this->match_percentage,
            'strengths' => $this->strengths ?? [],
            'weaknesses' => $this->weaknesses ?? [],
            'interview_questions' => $this->interview_questions ?? [],
        ];
    }
}
