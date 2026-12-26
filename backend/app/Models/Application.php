<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Application extends Model
{
    protected $table = 'applications';

    protected $primaryKey = 'application_id';

    public $timestamps = false;

    protected $fillable = [
        'seeker_id', 'job_id', 'job_post_id', 'status', 'applied_at', 'match_percentage',
        'strengths', 'weaknesses', 'interview_questions', 'interview_date', 'interview_link', 'company_notes',
    ];

    protected function casts(): array
    {
        return [
            'seeker_id' => 'integer',
            'job_id' => 'integer',
            'job_post_id' => 'integer',
            'applied_at' => 'datetime',
            'match_percentage' => 'integer',
            'strengths' => 'array',
            'weaknesses' => 'array',
            'interview_questions' => 'array',
            'interview_date' => 'datetime',
        ];
    }

    public static function statusCounts(Builder $applications): array
    {
        $counts = array_fill_keys(['pending', 'reviewed', 'shortlisted', 'interview', 'accepted', 'rejected', 'other'], 0);
        $statuses = $applications->selectRaw('LOWER(TRIM(applications.status)) AS status_key, COUNT(*) AS aggregate')
            ->groupByRaw('LOWER(TRIM(applications.status))')->pluck('aggregate', 'status_key');
        foreach ($statuses as $status => $count) {
            $bucket = match ($status) {
                'applied', 'pending' => 'pending',
                'reviewed', 'shortlisted', 'rejected' => $status,
                'interview', 'interview scheduled' => 'interview',
                'offered', 'accepted' => 'accepted',
                default => 'other',
            };
            $counts[$bucket] += (int) $count;
        }

        return $counts;
    }

    public function scopeConfirmedCourseEnrollment(Builder $query): void
    {
        // Both the free apply flow and the verified checkout create an Applied record.
        $query->join('job_posts as course', 'course.post_id', '=', 'applications.job_post_id')
            ->where('course.post_type', 'course')
            ->where('applications.status', 'Applied')
            ->where(function ($fees): void {
                $fees->where('course.course_fee_amount', 0)
                    ->orWhereExists(function ($payment): void {
                        $payment->select('id')->from('course_payments')
                            ->where('course.course_fee_amount', '>', 0)
                            ->whereColumn('course_payments.application_id', 'applications.application_id')
                            ->whereColumn('course_payments.seeker_id', 'applications.seeker_id')
                            ->whereColumn('course_payments.job_post_id', 'course.post_id')
                            ->whereColumn('course_payments.company_id', 'course.company_id')
                            ->where('course_payments.status', 'paid')
                            ->whereNotNull('course_payments.paid_at');
                    });
            });
    }

    public function seeker(): BelongsTo
    {
        return $this->belongsTo(Seeker::class, 'seeker_id', 'seeker_id');
    }

    public function job(): BelongsTo
    {
        return $this->belongsTo(Job::class, 'job_id', 'job_id');
    }

    public function jobPost(): BelongsTo
    {
        return $this->belongsTo(JobPost::class, 'job_post_id', 'post_id');
    }
}
