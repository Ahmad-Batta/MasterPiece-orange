<?php

namespace App\Models;

use App\Services\PlatformSettingsService;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Seeker extends Authenticatable
{
    use HasApiTokens, Notifiable;

    protected static function booted(): void
    {
        static::creating(function (Seeker $account): void {
            if (! array_key_exists('free_ai_uses_remaining', $account->getAttributes())) {
                $account->free_ai_uses_remaining = app(PlatformSettingsService::class)->current()->default_seeker_ai_uses;
            }
        });
    }

    protected $table = 'seeker';

    protected $primaryKey = 'seeker_id';

    public $timestamps = false;

    protected $fillable = [
        'first name', 'last name', 'email', 'hashed password', 'password', 'headline',
        'biography', 'linkedIn url', 'skills', 'created at', 'location',
        'major', 'major_id', 'completed_credit_hours', 'completed_course_codes',
        'target_career_path_id', 'category_id', 'Phone_number', 'profile_strength', 'is_active',
        'plan', 'plan_expires_at', 'free_ai_uses_remaining',
        'free_interview_used',
        'phone', 'city', 'linkedin_url', 'github_url', 'image_path', 'portfolio_url', 'university_id',
    ];

    protected $hidden = ['password', 'hashed password'];

    public function imageUrl(): ?string
    {
        if (! $this->image_path) {
            return null;
        }

        return asset('storage/'.$this->image_path);
    }

    protected function casts(): array
    {
        return [
            'created at' => 'datetime',
            'category_id' => 'integer',
            'Phone_number' => 'integer',
            'profile_strength' => 'integer',
            'is_active' => 'boolean',
            'password' => 'hashed',
            'plan_expires_at' => 'datetime',
            'free_ai_uses_remaining' => 'integer',
            'free_interview_used' => 'boolean',
            'major_id' => 'integer',
            'completed_credit_hours' => 'integer',
            'completed_course_codes' => 'array',
            'target_career_path_id' => 'integer',
        ];
    }

    public function getAuthPasswordName(): string
    {
        return 'password';
    }

    public function getAuthPassword(): string
    {
        return (string) $this->password;
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_id', 'category_id');
    }

    public function academicMajor(): BelongsTo
    {
        return $this->belongsTo(Major::class, 'major_id');
    }

    public function targetCareerPath(): BelongsTo
    {
        return $this->belongsTo(CareerPath::class, 'target_career_path_id');
    }

    public function applications(): HasMany
    {
        return $this->hasMany(Application::class, 'seeker_id', 'seeker_id');
    }

    public function payments(): MorphMany
    {
        return $this->morphMany(Payment::class, 'payable');
    }

}
