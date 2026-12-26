<?php

namespace App\Services;

use App\Models\Application;
use App\Models\Company;
use App\Models\CourseReview;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

class CompanyAnalyticsService
{
    public function summary(Company $company, string $period): array
    {
        $type = $company->provider_type;
        if (! in_array($type, ['course_provider', 'internship_provider'], true)) {
            return ['provider_type' => null];
        }

        $courses = $type === 'course_provider';
        $posts = $company->jobPosts()->where('post_type', $courses ? 'course' : 'internship');
        $current = (clone $posts)->selectRaw('status, COUNT(*) AS total')->groupBy('status')->pluck('total', 'status');
        $summary = [
            'provider_type' => $type,
            'active' => (int) ($current['active'] ?? 0),
            'closed' => (int) ($current['closed'] ?? 0),
        ];

        $end = now();
        $start = null;
        if ($period !== 'all') {
            $start = $end->copy()->startOfDay()->subDays((int) $period - 1);
        }

        $postIds = $posts->select('post_id');
        $applications = Application::query()->whereIn('applications.job_post_id', $postIds);
        $date = 'applications.applied_at';
        if ($courses) {
            // The enrollment scope checks eligibility. The join supplies the confirmation time for paid courses.
            $applications->confirmedCourseEnrollment()
                ->leftJoin('course_payments as payment', function ($join): void {
                    $join->on('payment.application_id', '=', 'applications.application_id')
                        ->on('payment.seeker_id', '=', 'applications.seeker_id')
                        ->on('payment.job_post_id', '=', 'course.post_id')
                        ->on('payment.company_id', '=', 'course.company_id')
                        ->where('course.course_fee_amount', '>', 0);
                });
            $date = 'COALESCE(payment.paid_at, applications.applied_at)';
        }

        $applications->whereRaw("$date <= ?", [$end]);
        if ($start) {
            $applications->whereRaw("$date >= ?", [$start]);
        }

        $summary['trend'] = $this->trend(clone $applications, $date, $start, $end);
        $summary['total'] = array_sum(array_column($summary['trend'], 'count'));
        $summary['popular'] = (clone $applications)
            ->join('job_posts as post', 'post.post_id', '=', 'applications.job_post_id')
            ->selectRaw('post.post_id, post.title, COUNT(*) AS total')
            ->groupBy('post.post_id', 'post.title')
            ->orderByDesc('total')->orderBy('post.post_id')->limit(5)->get();

        if ($courses) {
            return array_merge($summary, $this->courseRatings($postIds, $start, $end));
        }

        $summary['statuses'] = Application::statusCounts(clone $applications);
        $summary['offer_rate'] = null;
        if ($summary['total'] > 0) {
            $summary['offer_rate'] = round(100 * $summary['statuses']['accepted'] / $summary['total'], 2);
        }

        $applications->leftJoin('seeker', 'seeker.seeker_id', '=', 'applications.seeker_id');
        $summary['majors'] = $this->applicantsBy(clone $applications, 'majors', 'major_id');
        $summary['paths'] = $this->applicantsBy($applications, 'career_paths', 'target_career_path_id');

        return $summary;
    }

    private function courseRatings(HasMany $postIds, ?Carbon $start, Carbon $end): array
    {
        $reviews = CourseReview::published()->whereIn('course_reviews.job_post_id', $postIds)
            ->where('course_reviews.created_at', '<=', $end);
        if ($start) {
            $reviews->where('course_reviews.created_at', '>=', $start);
        }

        $ratings = (clone $reviews)->selectRaw('COUNT(*) AS total, AVG(rating) AS average_rating')->first();
        $result['reviews_count'] = (int) $ratings->total;
        $result['average_rating'] = $ratings->average_rating === null ? null : round($ratings->average_rating, 2);
        $result['highest_rated'] = $reviews->join('job_posts as post', 'post.post_id', '=', 'course_reviews.job_post_id')
            ->selectRaw('post.post_id, post.title, AVG(rating) AS average_rating, COUNT(*) AS reviews_count')
            ->groupBy('post.post_id', 'post.title')
            ->orderByDesc('average_rating')->orderByDesc('reviews_count')->orderBy('post.post_id')
            ->limit(5)->get();

        return $result;
    }

    private function applicantsBy(Builder $applications, string $table, string $column): Collection
    {
        return $applications->leftJoin($table.' as academic', 'academic.id', '=', 'seeker.'.$column)
            ->selectRaw('academic.id, academic.name_ar, academic.name_en, COUNT(DISTINCT applications.seeker_id) AS total')
            ->groupBy('academic.id', 'academic.name_ar', 'academic.name_en')
            ->orderByDesc('total')->orderByRaw('academic.id IS NULL')->orderBy('academic.id')->get();
    }

    private function trend(Builder $applications, string $date, ?Carbon $start, Carbon $end): array
    {
        $monthly = $start === null;
        $bucket = $monthly ? "SUBSTR(DATE($date), 1, 7)" : "DATE($date)";
        $counts = $applications->selectRaw("$bucket AS bucket, COUNT(*) AS total")
            ->groupByRaw($bucket)->orderBy('bucket')->pluck('total', 'bucket');

        if ($counts->isEmpty()) {
            return [];
        }

        if ($monthly) {
            $start = Carbon::parse($counts->keys()->first().'-01');
        }

        $trend = [];
        $cursor = $start->copy();
        while ($cursor <= $end) {
            $key = $cursor->format($monthly ? 'Y-m' : 'Y-m-d');
            $trend[] = ['date' => $key, 'count' => (int) ($counts[$key] ?? 0)];
            if ($monthly) {
                $cursor->addMonth();
            } else {
                $cursor->addDay();
            }
        }

        return $trend;
    }
}
