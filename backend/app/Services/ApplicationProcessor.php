<?php

namespace App\Services;

use App\Models\Application;
use App\Models\JobPost;
use App\Models\Seeker;
use Illuminate\Support\Facades\DB;

class ApplicationProcessor
{
    public function __construct(
        private readonly JobService $jobService,
    ) {}

    public function apply(Seeker $seeker, JobPost $post): ?Application
    {
        if ($post->status !== 'active') {
            return null;
        }

        if ($this->alreadyApplied($seeker, $post)) {
            return null;
        }

        $job = $this->jobService->ensureStandardJob($post);
        return DB::transaction(function () use ($seeker, $post, $job): ?Application {
            $lockedPost = JobPost::query()->whereKey($post->post_id)->lockForUpdate()->firstOrFail();
            if ($lockedPost->status !== 'active' || $this->alreadyApplied($seeker, $lockedPost)) {
                return null;
            }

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
