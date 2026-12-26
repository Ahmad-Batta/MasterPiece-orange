<?php

namespace App\Services;

use App\Models\Admin;
use App\Models\Application;
use App\Models\Company;
use App\Models\JobPost;
use App\Models\Seeker;
use App\Notifications\CareerNotification;

class NotificationService
{
    public function applicationCreated(Application $application, JobPost $post): void
    {
        if ($post->post_type === 'internship') {
            $post->company?->notify(new CareerNotification('training_application', [
                'application_id' => $application->application_id,
                'opportunity_title' => $post->title,
            ]));
        }

        if ($post->post_type === 'course') {
            $this->courseEnrolled($application, $post);
        }
    }

    public function courseReviewed(JobPost $post): void
    {
        $post->company->notify(new CareerNotification('course_review_created', [
            'opportunity_id' => $post->post_id,
            'opportunity_title' => $post->title,
        ]));
    }

    public function courseEnrolled(Application $application, JobPost $post): void
    {
        $details = [
            'application_id' => $application->application_id,
            'opportunity_title' => $post->title,
        ];
        $application->seeker?->notify(new CareerNotification('course_enrolled_student', $details));
        $post->company?->notify(new CareerNotification('course_enrolled_provider', $details));
    }

    public function applicationChanged(Application $application, bool $statusChanged, bool $interviewChanged): void
    {
        if ($application->jobPost?->post_type !== 'internship') {
            return;
        }
        if (! $statusChanged && ! $interviewChanged) {
            return;
        }

        $type = $application->status === 'Interview Scheduled' && ($statusChanged || $interviewChanged)
            ? 'interview_updated' : 'application_status';
        $application->seeker?->notify(new CareerNotification($type, [
            'application_id' => $application->application_id,
            'opportunity_title' => $application->jobPost?->title,
            'status' => $application->status,
        ]));
    }

    public function verificationRequested(Company $company): void
    {
        Admin::query()->where('is_active', true)->chunkById(100, function ($admins) use ($company): void {
            foreach ($admins as $admin) {
                $admin->notify(new CareerNotification('verification_requested', [
                    'company_id' => $company->company_id,
                    'company_name' => $company->company_name,
                ]));
            }
        }, 'admin_id');
    }

    public function verificationDecided(Company $company, string $status): void
    {
        $company->notify(new CareerNotification('verification_decided', [
            'status' => $status,
        ]));
    }

    public function opportunityPublished(JobPost $post): void
    {
        if (! in_array($post->post_type, ['internship', 'course'], true)) {
            return;
        }
        if (! app(OpportunityService::class)->matching(null, null, null)->whereKey($post->post_id)->exists()) {
            return;
        }

        $paths = $post->target_career_path_slugs ?? [];
        if (! $paths) {
            return;
        }

        Seeker::query()->where('is_active', true)
            ->whereHas('targetCareerPath', fn ($query) => $query->whereIn('slug', $paths))
            ->chunkById(100, function ($students) use ($post): void {
                foreach ($students as $student) {
                    $alreadySent = $student->notifications()
                        ->where('type', 'new_opportunity')
                        ->where('data->opportunity_id', $post->post_id)
                        ->exists();
                    if ($alreadySent) {
                        continue;
                    }
                    $student->notify(new CareerNotification('new_opportunity', [
                        'opportunity_id' => $post->post_id,
                        'opportunity_title' => $post->title,
                    ]));
                }
            }, 'seeker_id');
    }
}
