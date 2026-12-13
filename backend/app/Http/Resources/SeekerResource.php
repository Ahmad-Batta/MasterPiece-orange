<?php

namespace App\Http\Resources;

use App\Services\EmailOtpService;
use App\Services\InterviewAccessService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SeekerResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->seeker_id,
            'first_name' => $this->{'first name'},
            'last_name' => $this->{'last name'},
            'name' => trim($this->{'first name'}.' '.$this->{'last name'}),
            'email' => $this->email,
            'email_verified' => app(EmailOtpService::class)->isVerified($this->resource),
            'headline' => $this->headline,
            'bio' => $this->biography,
            'biography' => $this->biography,
            'major' => $this->major,
            'major_code' => $this->academicMajor?->code,
            'university_id' => $this->university_id,
            'category_id' => $this->category_id,
            'category' => $this->whenLoaded('category', fn () => $this->category?->category_name),
            'skills' => $this->decodeList($this->skills),
            'location' => $this->city ?? $this->location,
            'city' => $this->city,
            'governorate' => $this->city,
            'phone' => $this->phone ?? $this->Phone_number,
            'phone_number' => $this->phone ?? $this->Phone_number,
            'linkedin_url' => $this->linkedin_url ?? $this->{'linkedIn url'},
            'github_url' => $this->github_url,
            'portfolio_url' => $this->portfolio_url,
            'image_url' => $this->resource->imageUrl(),
            'avatar_url' => $this->resource->imageUrl(),
            'photo' => $this->resource->imageUrl(),
            'profile_strength' => (int) $this->profile_strength,
            'plan' => $this->plan ?? 'free',
            'plan_expires_at' => $this->plan_expires_at,
            'free_ai_uses_remaining' => (int) $this->free_ai_uses_remaining,
            'interview_prep' => app(InterviewAccessService::class)->status($this->resource),
        ];
    }

    private function decodeList(?string $value): array
    {
        $decoded = json_decode($value ?? '[]', true);
        if (is_array($decoded)) {
            return array_values($decoded);
        }

        $skills = [];
        foreach (explode(',', $value ?? '') as $index => $skill) {
            $skill = trim($skill);
            if ($skill) {
                $skills[$index] = $skill;
            }
        }

        return $skills;
    }

}
