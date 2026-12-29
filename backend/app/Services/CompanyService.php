<?php

namespace App\Services;

use App\Support\CompanyMasterProfile;
use App\Models\Application;
use App\Models\Company;
use App\Models\JobPost;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

class CompanyService
{
    public function uploadLogo(Company $company, UploadedFile $image): Company
    {
        $directory = 'company-logos/'.$company->getKey();
        $disk = Storage::disk('public');
        $path = $disk->putFile($directory, $image);
        if (! $path) {
            throw ValidationException::withMessages(['image' => 'The logo could not be stored.']);
        }

        try {
            [$saved, $previousUrl] = DB::transaction(function () use ($company, $disk, $path): array {
                $current = Company::query()->lockForUpdate()->findOrFail($company->getKey());
                $previousUrl = $current->logo_url;
                $current->update(['logo_url' => $disk->url($path)]);

                return [$current, $previousUrl];
            });
        } catch (Throwable $error) {
            $disk->delete($path);
            throw $error;
        }

        $baseUrl = rtrim($disk->url($directory), '/').'/';
        if (is_string($previousUrl) && str_starts_with($previousUrl, $baseUrl)) {
            $filename = substr($previousUrl, strlen($baseUrl));
            if (preg_match('/\A[a-zA-Z0-9]{40}\.(jpeg|jpg|png|webp)\z/', $filename)) {
                $disk->delete($directory.'/'.$filename);
            }
        }

        return $saved;
    }

    public function uploadVerificationDocument(Company $company, UploadedFile $document): Company
    {
        $disk = Storage::disk('local');
        $directory = 'company-verification/'.$company->getKey();
        $path = $disk->putFile($directory, $document);
        if (! $path) {
            throw ValidationException::withMessages(['document' => 'The verification document could not be stored.']);
        }

        try {
            [$saved, $previousPath] = DB::transaction(function () use ($company, $path): array {
                $current = Company::query()->lockForUpdate()->findOrFail($company->getKey());
                $previousPath = $current->verification_document_path;
                $wasPending = $current->verification_status === 'pending';
                $current->verification_document_path = $path;
                if ($current->verification_status !== 'verified') {
                    $current->verification_status = 'pending';
                }
                $current->save();
                if (! $wasPending && $current->verification_status === 'pending') {
                    app(NotificationService::class)->verificationRequested($current);
                }

                return [$current, $previousPath];
            });
        } catch (Throwable $error) {
            $disk->delete($path);
            throw $error;
        }

        if ($previousPath && $previousPath !== $path && str_starts_with($previousPath, $directory.'/')) {
            $disk->delete($previousPath);
        }

        return $saved;
    }

    public function stats(Company $company): array
    {
        $applications = Application::countable()->whereHas('jobPost', fn ($query) => $query->where('company_id', $company->company_id));
        $applicationTotals = $applications->selectRaw(
            'COUNT(*) AS total_applicants, SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) AS shortlisted_count, SUM(CASE WHEN status = ? THEN 1 ELSE 0 END) AS interview_count, AVG(match_percentage) AS average_match_percentage',
            ['Shortlisted', 'Interview Scheduled']
        )->first();
        $perJob = JobPost::query()->where('company_id', $company->company_id)
            ->withCount(['applications' => fn ($items) => $items->countable()])->withAvg('applications', 'match_percentage')
            ->orderByDesc('applications_count')->orderBy('title')->get(['post_id', 'title']);
        $applicantsPerJob = [];
        foreach ($perJob as $post) {
            $applicantsPerJob[] = [
                'job_post_id' => $post->post_id,
                'title' => $post->title,
                'applicants_count' => (int) $post->applications_count,
                'average_match_percentage' => round((float) ($post->applications_avg_match_percentage ?? 0), 2),
            ];
        }

        return [
            'course_revenue' => app(CoursePaymentService::class)->totals($company->company_id),
            'featured_promotion_spend' => app(FeaturedPromotionService::class)->totals($company->company_id),
            'active_jobs' => JobPost::query()->where('company_id', $company->company_id)->where('status', 'active')->count(),
            'total_applicants' => (int) $applicationTotals->total_applicants,
            'shortlisted_count' => (int) $applicationTotals->shortlisted_count,
            'interview_count' => (int) $applicationTotals->interview_count,
            'average_match_percentage' => round((float) $applicationTotals->average_match_percentage, 2),
            'applicants_per_job' => $applicantsPerJob,
        ];
    }

    public function profile(Company $company): Company
    {
        $score = $this->profileScore($company);
        if ((int) $company->profile_score !== $score) {
            $company->update(['profile_score' => $score]);
        }

        return $company->fresh();
    }

    public function updateProfile(Company $company, array $input): Company
    {
        if (array_key_exists('courses_commission_agreed', $input)) {
            if (! $company->courses_commission_agreed_at) {
                $input['courses_commission_agreed_at'] = now();
            }
            unset($input['courses_commission_agreed']);
        }

        if (array_key_exists('about', $input)) {
            $input['description'] = $input['about'];
            unset($input['about']);
        }

        if (array_key_exists('master_profile', $input) || array_key_exists('culture', $input)) {
            $stored = CompanyMasterProfile::read($company->culture);
            if (array_key_exists('master_profile', $input)) {
                $details = $input['master_profile'];
                if (array_key_exists('founded_date', $details)) {
                    $details['founded_year'] = $details['founded_date'] ? (int) substr($details['founded_date'], 0, 4) : null;
                } elseif (array_key_exists('founded_year', $details)) {
                    $details['founded_date'] = $details['founded_year'] ? $details['founded_year'].'-01-01' : null;
                }
                $stored['master_profile'] = array_replace($stored['master_profile'], $details);
                unset($input['master_profile']);
            }
            if (array_key_exists('culture', $input)) {
                $stored['culture'] = $input['culture'] ?? '';
            }
            $input['culture'] = CompanyMasterProfile::encode($stored);
        }

        $company->fill($input);
        $company->profile_score = $this->profileScore($company);
        $company->save();

        return $company->fresh();
    }

    public function profileScore(Company $company): int
    {
        $fields = [
            'company_name' => 20,
            'industry' => 15,
            'description' => 20,
            'culture' => 15,
            'location' => 10,
            'website' => 10,
            'email' => 10,
        ];

        $score = 0;
        foreach ($fields as $field => $weight) {
            $value = $field === 'culture' ? CompanyMasterProfile::read($company->culture)['culture'] : $company->getAttribute($field);
            if (filled($value)) {
                $score += $weight;
            }
        }

        return min(100, $score);
    }

    public function requestVerification(Company $company): Company
    {
        return DB::transaction(function () use ($company): Company {
            $current = Company::query()->lockForUpdate()->findOrFail($company->getKey());
            if ($current->verification_status !== 'unverified') {
                throw ValidationException::withMessages([
                    'verification_status' => ['Only unverified companies can submit a verification request.'],
                ]);
            }

            $current->update(['verification_status' => 'pending']);
            app(NotificationService::class)->verificationRequested($current);

            return $current->fresh();
        });
    }
}
