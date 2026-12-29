<?php

namespace App\Services;

use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\CoursePayment;
use App\Models\Job;
use App\Models\JobPost;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Throwable;

class JobService
{
    public function discover(array $filters): LengthAwarePaginator
    {
        $query = JobPost::available()
            ->where(fn (Builder $posts) => $posts->whereNull('post_type')->orWhereNotIn('post_type', ['internship', 'course']))
            ->with(['company', 'job.category']);

        if (filled($filters['job_type'] ?? null)) {
            $type = trim($filters['job_type']);
            $query->whereHas('job', fn (Builder $job) => $job->where('job_type', $type));
        }

        if (filled($filters['keyword'] ?? null)) {
            $keyword = '%'.trim($filters['keyword']).'%';
            $query->where(function (Builder $query) use ($keyword): void {
                $query->where('title', 'like', $keyword)
                    ->orWhere('content', 'like', $keyword)
                    ->orWhere('location', 'like', $keyword)
                    ->orWhereHas('job', fn (Builder $job) => $job->where('description', 'like', $keyword)
                        ->orWhere('required_skills', 'like', $keyword)->orWhere('location', 'like', $keyword))
                    ->orWhereHas('category', fn (Builder $category) => $category->where('category_name', 'like', $keyword))
                    ->orWhereHas('job.category', fn (Builder $category) => $category->where('category_name', 'like', $keyword))
                    ->orWhereHas('company', fn (Builder $company) => $company->where('company_name', 'like', $keyword));
            });
        }

        if (filled($filters['category_id'] ?? null)) {
            $query->where(fn (Builder $post) => $post->where('category_id', $filters['category_id'])
                ->orWhere(fn (Builder $legacy) => $legacy->whereNull('category_id')
                    ->whereHas('job', fn (Builder $job) => $job->where('category_id', $filters['category_id']))));
        }

        if (isset($filters['category_terms'])) {
            $query->where(function (Builder $post) use ($filters): void {
                foreach ($filters['category_terms'] as $term) {
                    $pattern = '%'.mb_strtolower($term).'%';
                    $matches = fn (Builder $category) => $category->whereRaw('LOWER(category_name) LIKE ?', [$pattern]);
                    $post->orWhereHas('category', $matches)
                        ->orWhere(fn (Builder $legacy) => $legacy->whereNull('category_id')->whereHas('job.category', $matches));
                }
            });
        }

        if (filled($filters['major'] ?? null)) {
            $major = '%'.trim($filters['major']).'%';
            $query->where(function (Builder $query) use ($major): void {
                $query->where('title', 'like', $major)
                    ->orWhereHas('job.category', fn (Builder $category) => $category->where('category_name', 'like', $major));
            });
        }

        if (filled($filters['location'] ?? null)) {
            $location = '%'.trim($filters['location']).'%';
            $query->where(function (Builder $query) use ($location): void {
                $query->whereHas('job', fn (Builder $job) => $job->where('location', 'like', $location))
                    ->orWhereHas('company', fn (Builder $company) => $company->where('location', 'like', $location));
            });
        }

        if (filled($filters['salary_min'] ?? null)) {
            $query->where(fn (Builder $query) => $query->whereNull('salary_max')->orWhere('salary_max', '>=', $filters['salary_min']));
        }
        if (filled($filters['salary_max'] ?? null)) {
            $query->where(fn (Builder $query) => $query->whereNull('salary_min')->orWhere('salary_min', '<=', $filters['salary_max']));
        }

        return $query->orderByDesc('is_featured')->orderByDesc('created_at')->orderByDesc('post_id')->paginate(15);
    }

    public function companyJobs(Company $company): LengthAwarePaginator
    {
        return JobPost::query()->where('company_id', $company->company_id)
            ->with(['company', 'job.category', 'category'])
            ->withCount(['applications' => fn ($items) => $items->countable()])->withRatings()
            ->orderByDesc('created_at')->orderByDesc('post_id')->paginate(15);
    }

    public function createPost(Company $company, array $input): JobPost
    {
        return $this->savePost($company, null, $input);
    }

    public function updatePost(Company $company, int $postId, array $input): JobPost
    {
        return $this->savePost($company, $postId, $input);
    }

    private function savePost(Company $company, ?int $postId, array $input): JobPost
    {
        $newPath = null;
        $oldPath = null;
        try {
            $saved = DB::transaction(function () use ($company, $postId, $input, &$newPath, &$oldPath): JobPost {
                $post = new JobPost;
                if ($postId !== null) {
                    $post = JobPost::query()->where('company_id', $company->company_id)
                        ->whereKey($postId)->lockForUpdate()->firstOrFail();
                }
                $wasActive = $post->status === 'active';
                $typed = $this->usesProviderPost($post, $company);
                if ($typed && isset($input['technologies'])) {
                    $post->technologies = $input['technologies'];
                }
                if ($typed && isset($input['cover_image'])) {
                    $oldPath = $post->cover_image_path;
                    $newPath = Storage::disk('public')->putFile('opportunity-covers/'.$company->company_id, $input['cover_image']);
                    if (! $newPath) {
                        throw ValidationException::withMessages(['cover_image' => 'Cover upload failed.']);
                    }
                    $post->cover_image_path = $newPath;
                }

                $this->syncPost($post, $company, $input);
                if (! $wasActive && $post->status === 'active') {
                    app(NotificationService::class)->opportunityPublished($post);
                }

                return $post->fresh(['company', 'job.category']);
            });
        } catch (Throwable $error) {
            if ($newPath) {
                Storage::disk('public')->delete($newPath);
            }
            throw $error;
        }

        $saved->deleteCover($oldPath);

        return $saved;
    }

    public function deletePost(Company $company, int $postId): array
    {
        $post = JobPost::query()->where('company_id', $company->company_id)->whereKey($postId)->firstOrFail();
        $hasHistory = $post->applications()->exists()
            || CoursePayment::query()->where('job_post_id', $post->post_id)->exists();

        if ($hasHistory) {
            $post->update(['status' => 'closed']);

            return ['closed' => true];
        }

        $job = $post->job;
        $post->delete();
        if ($job && ! $job->applications()->exists() && ! $job->jobPosts()->exists()) {
            $job->delete();
        }

        return ['closed' => false];
    }

    public function applicants(Company $company, int $postId, array $filters = []): LengthAwarePaginator
    {
        $post = JobPost::query()->where('company_id', $company->company_id)->whereKey($postId)->firstOrFail();

        $query = Application::query()->where('job_post_id', $post->post_id)
            ->with(['seeker', 'jobPost.company', 'jobPost.job.category']);
        if ($post->post_type === 'course') {
            $query->countable();
        }
        if (filled($filters['status'] ?? null)) {
            $query->where('status', $filters['status']);
        }

        return ($filters['sort'] ?? 'match_score') === 'latest'
            ? $query->orderByDesc('applied_at')->orderByDesc('application_id')->paginate(25)
            : $query->orderByDesc('match_percentage')->orderByDesc('applied_at')->orderByDesc('application_id')->paginate(25);
    }

    public function applicantDetails(Company $company, int $applicationId): Application
    {
        return Application::query()->whereKey($applicationId)
            ->whereHas('jobPost', fn (Builder $post) => $post->where('company_id', $company->company_id))
            ->with(['seeker.academicMajor', 'seeker.targetCareerPath', 'jobPost.company', 'jobPost.job.category'])
            ->firstOrFail();
    }

    public function updateApplicationStatus(Company $company, int $applicationId, array $data): Application
    {
        return DB::transaction(function () use ($company, $applicationId, $data): Application {
            $application = Application::query()->whereKey($applicationId)
                ->whereHas('jobPost', fn (Builder $post) => $post->where('company_id', $company->company_id))
                ->lockForUpdate()->firstOrFail();
            if ($application->jobPost->post_type === 'course') {
                throw ValidationException::withMessages(['status' => $this->courseMessage(
                    'Course enrollments do not use training application statuses.',
                    'لا يمكن تغيير حالة تسجيل الدورة باستخدام مراحل طلبات التدريب.'
                )]);
            }

            $oldStatus = $application->status;
            $oldDate = $application->interview_date?->toDateTimeString();
            $oldLink = $application->interview_link;
            if ($data['status'] !== 'Interview Scheduled') {
                $data['interview_date'] = null;
                $data['interview_link'] = null;
            }
            $application->update($data);
            $statusChanged = $oldStatus !== $application->status;
            $interviewChanged = $application->status === 'Interview Scheduled'
                && ($oldDate !== $application->interview_date?->toDateTimeString() || $oldLink !== $application->interview_link);
            app(NotificationService::class)->applicationChanged($application, $statusChanged, $interviewChanged);

            return $application->fresh(['seeker', 'jobPost.company', 'jobPost.job.category']);
        });
    }

    public function ensureStandardJob(JobPost $post): Job
    {
        if ($post->job_id && $post->job) {
            return $post->job;
        }

        $company = $post->company;
        $category = Category::query()->where('category_name', $company?->industry)->first()
            ?? Category::query()->first()
            ?? Category::query()->create(['category_name' => 'Other']);

        $job = Job::query()->create([
            'company_id' => $post->company_id,
            'category_id' => $category->category_id,
            'title' => $post->title,
            'description' => $post->content,
            'location' => $company?->location ?? 'Not specified',
            'job_type' => 'Full-time',
            'required_skills' => '[]',
        ]);

        $post->forceFill(['job_id' => $job->job_id])->save();

        return $job;
    }

    private function courseMessage(string $english, string $arabic): string
    {
        return request()->getPreferredLanguage(['en', 'ar']) === 'ar' ? $arabic : $english;
    }

    private function protectCourseHistory(JobPost $post, string $type, ?float $fee): void
    {
        if (! $post->exists || $post->post_type !== 'course') {
            return;
        }

        $wasPaid = (float) $post->course_fee_amount > 0;
        $willBePaid = round((float) $fee, 2) > 0;
        if ($type === 'course' && $wasPaid === $willBePaid) {
            return;
        }

        $payments = CoursePayment::where('job_post_id', $post->post_id)
            ->whereIn('status', ['pending', 'paid']);
        if (! $post->applications()->exists() && ! $payments->exists()) {
            return;
        }

        if ($type !== 'course') {
            throw ValidationException::withMessages(['status' => $this->courseMessage(
                'A course with enrollments or payments cannot become training.',
                'لا يمكن تحويل دورة لها تسجيلات أو دفعات إلى تدريب.'
            )]);
        }

        throw ValidationException::withMessages(['course_fee_amount' => $this->courseMessage(
            'This course has enrollments or payments. You cannot switch between free and paid.',
            'توجد تسجيلات أو دفعات لهذه الدورة. لا يمكن تحويلها بين مجانية ومدفوعة.'
        )]);
    }

    public function validateCourse(JobPost $post, Company $company): void
    {
        $publishing = $post->status === 'active' && (! $post->exists || $post->isDirty('status'));
        if ($publishing && ! $company->courses_commission_agreed_at) {
            throw ValidationException::withMessages(['status' => 'Accept the course commission before publishing.']);
        }

        // Leave historical prices alone on unrelated edits or closure.
        $priceChanged = $post->isDirty(['course_fee_amount', 'course_fee_currency']);
        if (($publishing || $priceChanged) && (float) $post->course_fee_amount > 0 && $post->course_fee_currency !== 'JOD') {
            throw ValidationException::withMessages(['course_fee_currency' => 'Paid course fees must be in JOD.']);
        }
    }

    private function usesProviderPost(JobPost $post, Company $company): bool
    {
        return $company->provider_type && (! $post->exists || in_array($post->post_type, ['internship', 'course'], true));
    }

    private function syncPost(JobPost $post, Company $company, array $input): void
    {
        $status = $input['status'] ?? $post->status ?? 'active';
        $isPublishingWithoutVerification = $status === 'active' && $company->verification_status !== 'verified';
        if ($isPublishingWithoutVerification) {
            throw ValidationException::withMessages(['status' => 'Company verification is required before publishing an active job.']);
        }

        if ($this->usesProviderPost($post, $company)) {
            $type = $company->provider_type === 'course_provider' ? 'course' : 'internship';
            $this->protectCourseHistory($post, $type, $input['course_fee_amount'] ?? $post->course_fee_amount);
            $majors = $input['target_major_codes'] ?? $post->target_major_codes ?? [];
            $paths = $input['target_career_path_slugs'] ?? $post->target_career_path_slugs ?? [];
            if (! $majors || ! $paths) {
                throw ValidationException::withMessages(['target_major_codes' => 'Target majors and career paths are required.']);
            }
            if ($type === 'course') {
                $fee = $input['course_fee_amount'] ?? $post->course_fee_amount;
                $currency = $input['course_fee_currency'] ?? $post->course_fee_currency;
                if ($fee === null || ! $currency) {
                    throw ValidationException::withMessages(['course_fee_amount' => 'Course fee and currency are required.']);
                }
                if ((float) $fee > 0 && round((float) $fee, 2) <= 0) {
                    throw ValidationException::withMessages(['course_fee_amount' => $this->courseMessage(
                        'A paid course must cost at least 0.01 JOD.',
                        'يجب ألا تقل رسوم الدورة المدفوعة عن ⁦0.01⁩ دينار أردني.'
                    )]);
                }
            }

            $internshipDetails = null;
            $internshipDurationWeeks = null;
            $isUniversityRequirement = false;
            $courseDetails = null;
            $courseFeeAmount = null;
            $courseFeeCurrency = null;
            if ($type === 'internship') {
                $internshipDetails = $input['internship_details'] ?? $post->internship_details;
                $internshipDurationWeeks = $input['internship_duration_weeks'] ?? $post->internship_duration_weeks;
                $isUniversityRequirement = $input['is_university_requirement'] ?? $post->is_university_requirement ?? false;
            } else {
                $courseDetails = $input['course_details'] ?? $post->course_details;
                $courseFeeAmount = $input['course_fee_amount'] ?? $post->course_fee_amount;
                $courseFeeCurrency = $input['course_fee_currency'] ?? $post->course_fee_currency;
            }

            $post->fill([
                'company_id' => $company->company_id,
                'title' => $input['title'] ?? $post->title,
                'content' => $input['content'] ?? $post->content,
                'post_type' => $type,
                'status' => $status,
                'location' => $input['location'] ?? $post->location ?? $company->location,
                'target_major_codes' => $majors,
                'target_career_path_slugs' => $paths,
                'required_academic_course_codes' => $input['required_academic_course_codes'] ?? $post->required_academic_course_codes,
                'internship_details' => $internshipDetails,
                'internship_duration_weeks' => $internshipDurationWeeks,
                'is_university_requirement' => $isUniversityRequirement,
                'course_details' => $courseDetails,
                'course_fee_amount' => $courseFeeAmount,
                'course_fee_currency' => $courseFeeCurrency,
            ]);
            if ($type === 'course') {
                $this->validateCourse($post, $company);
            }
            $post->save();

            return;
        }

        $existingJob = $post->job;
        $categoryId = $input['category_id'] ?? $existingJob?->category_id;
        if (! $categoryId) {
            $categoryId = Category::query()->where('category_name', $company->industry)->value('category_id');
            if ($categoryId === null) {
                $categoryId = Category::query()->value('category_id');
            }
            if ($categoryId === null) {
                $categoryId = Category::query()->create(['category_name' => 'Other'])->category_id;
            }
        }

        $title = $input['title'] ?? $post->title;
        $content = $input['content'] ?? $post->content;
        $requiredSkills = $input['required_skills'] ?? null;
        if ($requiredSkills === null) {
            $requiredSkills = json_decode($existingJob?->required_skills ?? '[]', true) ?: [];
        }
        $job = $existingJob ?? new Job;
        $job->fill([
            'company_id' => $company->company_id,
            'category_id' => $categoryId,
            'title' => $title,
            'description' => $content,
            'location' => $input['location'] ?? $company->location,
            'job_type' => $input['job_type'] ?? $existingJob?->job_type ?? 'Full-time',
            'required_skills' => json_encode($requiredSkills, JSON_THROW_ON_ERROR),
        ]);
        $job->save();

        $post->fill([
            'company_id' => $company->company_id,
            'job_id' => $job->job_id,
            'title' => $title,
            'content' => $content,
            'post_type' => 'job',
            'is_university_requirement' => false,
            'status' => $status,
            'salary_min' => $input['salary_min'] ?? $post->salary_min,
            'salary_max' => $input['salary_max'] ?? $post->salary_max,
            'experience_level' => $input['experience_level'] ?? $post->experience_level,
        ]);
        $post->save();
    }
}
