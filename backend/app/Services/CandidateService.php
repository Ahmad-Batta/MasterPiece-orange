<?php

namespace App\Services;

use App\Models\Application;
use App\Models\Seeker;
use Illuminate\Http\UploadedFile;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

class CandidateService
{
    public function profile(Seeker $seeker): Seeker
    {
        $score = $this->profileStrength($seeker);
        if ((int) $seeker->profile_strength !== $score) {
            $seeker->update(['profile_strength' => $score]);
        }

        return $seeker->fresh(['category']);
    }

    public function updateProfile(Seeker $seeker, array $input): Seeker
    {
        $map = [
            'first_name' => 'first name',
            'last_name' => 'last name',
            'phone_number' => 'Phone_number',
        ];

        if (array_key_exists('bio', $input)) {
            $input['biography'] = $input['bio'];
            unset($input['bio']);
        }
        // Update legacy fields with the canonical values where they fit.
        if (array_key_exists('city', $input)) {
            $input['location'] = mb_substr($input['city'] ?? '', 0, 50);
        } elseif (array_key_exists('location', $input)) {
            $input['city'] = null;
        }
        if (array_key_exists('phone', $input)) {
            $phone = $input['phone'];
            $input['phone_number'] = $phone !== null && preg_match('/^[1-9][0-9]*$/D', $phone)
                && (float) $phone <= 2147483647 ? (int) $phone : null;
        } elseif (array_key_exists('phone_number', $input)) {
            $input['phone'] = $input['phone_number'] === null ? null : (string) $input['phone_number'];
        }
        if (array_key_exists('linkedin_url', $input)) {
            $seeker->{'linkedIn url'} = mb_strlen($input['linkedin_url'] ?? '') <= 100
                ? ($input['linkedin_url'] ?? '') : '';
        }

        foreach ($input as $key => $value) {
            $column = $map[$key] ?? $key;
            if ($value === null && in_array($column, ['headline', 'biography', 'location', 'major'], true)) {
                $value = '';
            }
            $seeker->setAttribute($column, $key === 'skills' ? json_encode($value, JSON_THROW_ON_ERROR) : $value);
        }

        $seeker->profile_strength = $this->profileStrength($seeker);
        $seeker->save();

        return $seeker->fresh(['category']);
    }

    public function uploadImage(Seeker $seeker, UploadedFile $file): Seeker
    {
        $directory = 'seeker-images/'.$seeker->getKey();
        $disk = Storage::disk('public');
        $path = $disk->putFile($directory, $file);
        if ($path === false) {
            throw ValidationException::withMessages(['image' => ['The image could not be stored.']]);
        }

        try {
            $previous = DB::transaction(function () use ($seeker, $path): ?string {
                $account = Seeker::query()->lockForUpdate()->findOrFail($seeker->getKey());
                $previous = $account->image_path;
                $account->image_path = $path;
                $account->profile_strength = $this->profileStrength($account);
                $account->save();

                return $previous;
            });
        } catch (Throwable $exception) {
            $disk->delete($path);
            throw $exception;
        }

        if ($previous && str_starts_with($previous, $directory.'/')) {
            $disk->delete($previous);
        }

        return $seeker->fresh(['category']);
    }

    public function profileStrength(Seeker $seeker): int
    {
        $hasText = fn ($value): bool => is_scalar($value) && trim((string) $value) !== '';
        $checks = [
            $hasText($seeker->{'first name'}),
            $hasText($seeker->{'last name'}),
            $hasText($seeker->image_path),
            $hasText($seeker->major),
            $hasText($seeker->city) || $hasText($seeker->location),
            $hasText($seeker->phone) || $hasText($seeker->Phone_number),
            $hasText($seeker->biography),
        ];

        $completed = count(array_filter($checks));

        return (int) round($completed / count($checks) * 100);
    }

    public function applications(Seeker $seeker, array $filters = []): LengthAwarePaginator
    {
        return Application::query()
            ->where('seeker_id', $seeker->seeker_id)
            ->when(isset($filters['status']), fn ($query) => $query->whereRaw('LOWER(status) = ?', [strtolower($filters['status'])]))
            ->when(isset($filters['job_post_ids']), fn ($query) => $query->whereIn('job_post_id', $filters['job_post_ids']))
            ->with(['jobPost.company', 'jobPost.job.category'])
            ->orderByDesc('applied_at')
            ->orderByDesc('application_id')
            ->paginate(15);
    }

    public function applicationSummary(Seeker $seeker): array
    {
        $applications = Application::where('seeker_id', $seeker->seeker_id);
        $total = (clone $applications)->countable()->count();
        $counts = $applications->whereDoesntHave('jobPost', fn ($post) => $post->where('post_type', 'course'))
            ->selectRaw('LOWER(status) AS status_key, COUNT(*) AS aggregate')
            ->groupByRaw('LOWER(status)')->pluck('aggregate', 'status_key');

        return [
            'total' => $total,
            'review' => (int) $counts->only(['applied', 'pending', 'interview scheduled', 'interview'])->sum(),
            'shortlisted' => (int) $counts->only(['shortlisted', 'offered'])->sum(),
        ];
    }

}
