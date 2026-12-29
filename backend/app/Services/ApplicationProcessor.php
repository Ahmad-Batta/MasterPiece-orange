<?php

namespace App\Services;

use App\Models\Application;
use App\Models\JobPost;
use App\Models\Seeker;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ApplicationProcessor
{
    public function __construct(
        private readonly JobService $jobService,
    ) {}

    public function apply(Seeker $seeker, JobPost $post): ?Application
    {
        return DB::transaction(function () use ($seeker, $post): ?Application {
            $lockedPost = JobPost::query()->whereKey($post->post_id)->lockForUpdate()->firstOrFail();
            // Keep the provider's eligibility stable until the application is saved.
            $company = $lockedPost->company()->sharedLock()->firstOrFail();
            $lockedPost->setRelation('company', $company);
            abort_unless(JobPost::available()->whereKey($lockedPost->post_id)->exists(), 404);

            // Check the current fee under the post lock. Only checkout creates paid enrollments.
            if ($lockedPost->post_type === 'course' && (float) $lockedPost->course_fee_amount > 0) {
                $enrolled = Application::confirmedCourseEnrollment()
                    ->where('applications.seeker_id', $seeker->seeker_id)
                    ->where('applications.job_post_id', $lockedPost->post_id)->exists();
                if (! $enrolled) {
                    throw ValidationException::withMessages(['course' => 'COURSE_PAYMENT_REQUIRED'])->status(402);
                }

                return null;
            }

            if ($this->alreadyApplied($seeker, $lockedPost)) {
                return null;
            }

            $job = $this->jobService->ensureStandardJob($lockedPost);
            $application = Application::query()->create([
                'seeker_id' => $seeker->seeker_id,
                'job_id' => $job->job_id,
                'job_post_id' => $lockedPost->post_id,
                'status' => 'Applied',
                'applied_at' => now(),
            ]);

            app(NotificationService::class)->applicationCreated($application, $lockedPost);

            return $application;
        });
    }

    private function alreadyApplied(Seeker $seeker, JobPost $post): bool
    {
        return Application::query()->where('seeker_id', $seeker->seeker_id)
            ->where(function ($query) use ($post): void {
                $query->where('job_post_id', $post->post_id);
                if ($post->job_id) {
                    $query->orWhere('job_id', $post->job_id);
                }
            })->exists();
    }
}
