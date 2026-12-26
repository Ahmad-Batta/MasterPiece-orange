<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CourseReview extends Model
{
    protected $fillable = ['seeker_id', 'job_post_id', 'rating', 'comment', 'share_profile'];

    protected $casts = ['rating' => 'integer', 'is_visible' => 'boolean', 'share_profile' => 'boolean'];

    public function seeker(): BelongsTo
    {
        return $this->belongsTo(Seeker::class, 'seeker_id', 'seeker_id');
    }

    public function jobPost(): BelongsTo
    {
        return $this->belongsTo(JobPost::class, 'job_post_id', 'post_id');
    }

    public static function confirmedEnrollment(): Builder
    {
        return Application::confirmedCourseEnrollment()
            ->whereColumn('applications.seeker_id', 'course_reviews.seeker_id')
            ->whereColumn('applications.job_post_id', 'course_reviews.job_post_id');
    }

    public function scopePublished(Builder $query): void
    {
        $query->where('is_visible', true)
            ->whereExists(self::confirmedEnrollment()->select('applications.application_id')->toBase());
    }

    public function displayName(): string
    {
        $first = trim($this->seeker->{'first name'} ?? '');
        $last = trim($this->seeker->{'last name'} ?? '');
        if ($first === '' || $last === '') {
            return '';
        }
        $name = $first.' '.$last;

        // Keep the generic label for contact details or malformed profile names.
        return preg_match("/^[\p{L}\p{M} .’'-]+$/u", $name) ? $name : '';
    }

    public function avatarPath(): ?string
    {
        $path = $this->seeker?->image_path;
        $directory = 'seeker-images/'.$this->seeker_id.'/';
        if (! $path || ! str_starts_with($path, $directory)) {
            return null;
        }
        if (! preg_match('/^[a-z0-9_-]+\.(jpg|jpeg|png|webp)$/iD', substr($path, strlen($directory)))) {
            return null;
        }

        return $path;
    }
}
