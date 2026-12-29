<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Storage;

class JobPost extends Model
{
    protected $table = 'job_posts';

    protected $primaryKey = 'post_id';

    public $timestamps = false;

    protected $hidden = ['cover_image_path'];

    protected $fillable = [
        'company_id', 'job_id', 'title', 'content', 'post_type', 'created_at', 'status',
        'salary_min', 'salary_max', 'experience_level', 'category_id', 'location',
        'target_major_codes', 'target_career_path_slugs', 'required_academic_course_codes', 'internship_details',
        'internship_duration_weeks', 'course_details', 'course_fee_amount', 'course_fee_currency',
        'is_university_requirement',
        'is_featured', 'technologies',
    ];

    protected function casts(): array
    {
        return [
            'company_id' => 'integer',
            'job_id' => 'integer',
            'category_id' => 'integer',
            'salary_min' => 'decimal:2',
            'salary_max' => 'decimal:2',
            'technologies' => 'array',
            'target_major_codes' => 'array',
            'target_career_path_slugs' => 'array',
            'required_academic_course_codes' => 'array',
            'internship_duration_weeks' => 'integer',
            'course_fee_amount' => 'decimal:2',
            'is_university_requirement' => 'boolean',
            'is_featured' => 'boolean',
            'created_at' => 'datetime',
        ];
    }

    public function opportunityMedia(): array
    {
        return [
            'post_type' => $this->post_type,
            'cover_image_url' => $this->cover_image_path ? Storage::disk('public')->url($this->cover_image_path) : null,
            'technologies' => $this->technologies ?? [],
        ];
    }

    public function deleteCover(?string $path): void
    {
        if ($path && str_starts_with($path, 'opportunity-covers/'.$this->company_id.'/')) {
            Storage::disk('public')->delete($path);
        }
    }

    protected static function booted(): void
    {
        static::deleted(function (JobPost $post): void {
            $post->deleteCover($post->cover_image_path);
        });
    }

    public function scopeAvailable(Builder $query): void
    {
        $query->where('status', 'active')
            ->whereHas('company', function (Builder $company): void {
                $company->where('verification_status', 'verified')->where('is_active', true);
            })
            ->where(function (Builder $posts): void {
                // Legacy jobs do not have a required provider type.
                $posts->whereNull('post_type')->orWhereNotIn('post_type', ['internship', 'course']);
                $posts->orWhere(function (Builder $training): void {
                    $training->where('post_type', 'internship')
                        ->whereHas('company', fn (Builder $company) => $company->where('provider_type', 'internship_provider'));
                });
                $posts->orWhere(function (Builder $courses): void {
                    $courses->where('post_type', 'course')
                        ->whereHas('company', fn (Builder $company) => $company->where('provider_type', 'course_provider'));
                });
            });
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class, 'company_id', 'company_id');
    }

    public function job(): BelongsTo
    {
        return $this->belongsTo(Job::class, 'job_id', 'job_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_id', 'category_id');
    }

    public function publishedReviews(): HasMany
    {
        return $this->hasMany(CourseReview::class, 'job_post_id', 'post_id')->published();
    }

    public function scopeWithRatings(Builder $query): void
    {
        $query->withCount('publishedReviews as reviews_count')
            ->withAvg('publishedReviews as average_rating', 'rating');
    }

    public function applications(): HasMany
    {
        return $this->hasMany(Application::class, 'job_post_id', 'post_id');
    }

}
