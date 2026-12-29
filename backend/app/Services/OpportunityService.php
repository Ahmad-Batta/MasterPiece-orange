<?php

namespace App\Services;

use App\Models\JobPost;
use Illuminate\Database\Eloquent\Builder;

class OpportunityService
{
    public function matching(?string $providerType, ?string $majorCode, ?string $pathSlug, ?string $search = null): Builder
    {
        $query = JobPost::available()->whereIn('post_type', ['internship', 'course'])
            ->with(['company', 'job.category', 'category']);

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
