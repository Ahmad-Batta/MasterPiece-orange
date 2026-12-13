<?php

namespace App\Services;

use App\Models\JobPost;
use Illuminate\Database\Eloquent\Builder;

class OpportunityService
{
    public function matching(?string $providerType, ?string $majorCode, ?string $pathSlug, ?string $search = null): Builder
    {
        $query = JobPost::query()->where('status', 'active')
            ->where(function (Builder $posts): void {
                $posts->where(function (Builder $internships): void {
                    $internships->where('post_type', 'internship')
                        ->whereHas('company', fn (Builder $company) => $company->where('provider_type', 'internship_provider'));
                })->orWhere(function (Builder $courses): void {
                    $courses->where('post_type', 'course')
                        ->whereHas('company', fn (Builder $company) => $company->where('provider_type', 'course_provider'));
                });
            })
            ->whereHas('company', function (Builder $company): void {
                $company->where('verification_status', 'verified')->where('is_active', true);
            })->with(['company', 'job.category', 'category']);

        if ($providerType) {
            $query->where('post_type', $providerType === 'course_provider' ? 'course' : 'internship');
        }
        if ($majorCode) {
            $query->whereJsonContains('target_major_codes', $majorCode);
        }
        if ($pathSlug) {
            $query->whereJsonContains('target_career_path_slugs', $pathSlug);
        }
        if (filled($search)) {
            $keyword = '%'.trim($search).'%';
            $query->where(function (Builder $posts) use ($keyword): void {
                $posts->where('title', 'like', $keyword)->orWhere('content', 'like', $keyword);
            });
        }

        return $query;
    }
}
