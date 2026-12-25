<?php

namespace App\Models;

use App\Services\PlatformSettingsService;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\HasApiTokens;

class Company extends Authenticatable
{
    use HasApiTokens, Notifiable;

    protected static function booted(): void
    {
        static::creating(function (Company $account): void {
            if (! array_key_exists('free_ai_uses_remaining', $account->getAttributes())) {
                $account->free_ai_uses_remaining = app(PlatformSettingsService::class)->current()->default_company_ai_uses;
            }
        });
    }

    protected $table = 'companies';

    protected $primaryKey = 'company_id';

    public $timestamps = false;

    protected $fillable = [
        'company_name', 'industry', 'description', 'location', 'website', 'logo_url',
        'created_at', 'email', 'password', 'culture', 'verification_status', 'profile_score', 'is_active',
        'plan', 'plan_expires_at', 'free_ai_uses_remaining', 'provider_type',
        'courses_commission_agreed_at',
    ];

    protected $hidden = ['password', 'verification_document_path'];

    public function getLogoUrlAttribute(?string $value): ?string
    {
        if (! $value) {
            return $value;
        }

        $oldPrefix = 'http://localhost/storage/company-logos/'.$this->getKey().'/';
        if (! str_starts_with($value, $oldPrefix)) {
            return $value;
        }

        $filename = substr($value, strlen($oldPrefix));

        return Storage::disk('public')->url('company-logos/'.$this->getKey().'/'.$filename);
    }

    public function hasVerificationDocument(): bool
    {
        $path = $this->verification_document_path;
        if (! is_string($path)) {
            return false;
        }
        if (! str_starts_with($path, 'company-verification/'.$this->getKey().'/')) {
            return false;
        }

        return Storage::disk('local')->exists($path);
    }

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
            'password' => 'hashed',
            'profile_score' => 'integer',
            'is_active' => 'boolean',
            'plan_expires_at' => 'datetime',
            'free_ai_uses_remaining' => 'integer',
            'courses_commission_agreed_at' => 'datetime',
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

    public function jobs(): HasMany
    {
        return $this->hasMany(Job::class, 'company_id', 'company_id');
    }

    public function jobPosts(): HasMany
    {
        return $this->hasMany(JobPost::class, 'company_id', 'company_id');
    }

    public function payments(): MorphMany
    {
        return $this->morphMany(Payment::class, 'payable');
    }

}
