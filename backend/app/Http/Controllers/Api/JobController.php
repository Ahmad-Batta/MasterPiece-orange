<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\ApplicationResource;
use App\Http\Resources\JobPostResource;
use App\Models\Category;
use App\Models\JobPost;
use App\Models\CoursePayment;
use App\Models\Seeker;
use App\Services\ApplicationProcessor;
use App\Services\JobService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class JobController extends Controller
{
    public function __construct(
        private readonly JobService $jobService,
        private readonly ApplicationProcessor $applicationProcessor,
    ) {}

    public function categories(): JsonResponse
    {
        $items = Category::query()->orderBy('category_name')->orderBy('category_id')
            ->get(['category_id', 'category_name'])
            ->map(fn (Category $category): array => ['id' => $category->category_id, 'name' => $category->category_name]);

        return ApiResponse::success(['items' => $items]);
    }

    public function index(Request $request): JsonResponse
    {
        $categoryTerms = $request->validate([
            'category_terms' => ['sometimes', 'array', 'min:1', 'max:8'],
            'category_terms.*' => ['required', 'string', 'max:50'],
        ]);
        $jobs = $this->jobService->discover($request->only(['keyword', 'category_id', 'major', 'location', 'salary_min', 'salary_max', 'job_type']) + $categoryTerms);
        $items = $jobs->getCollection()->map(fn (JobPost $post) => (new JobPostResource($post))->resolve())->all();

        return ApiResponse::success([
            'items' => $items,
            'pagination' => ['current_page' => $jobs->currentPage(), 'last_page' => $jobs->lastPage(), 'per_page' => $jobs->perPage(), 'total' => $jobs->total()],
        ]);
    }

    public function apply(Request $request, int $id): JsonResponse
    {
        /** @var Seeker $seeker */
        $seeker = $request->user();
        $post = JobPost::query()->findOrFail($id);
        if ($post->post_type === 'course' && (float) $post->course_fee_amount > 0) {
            $paid = CoursePayment::query()->where('seeker_id', $seeker->seeker_id)
                ->where('job_post_id', $post->post_id)->where('status', 'paid')->exists();
            if (! $paid) {
                return ApiResponse::error('Pay for this course before enrolling.', ['course' => ['COURSE_PAYMENT_REQUIRED']], 402);
            }
        }
        if ($post->post_type === 'internship' && $post->is_university_requirement && $seeker->completed_credit_hours < 90) {
            $message = 'University-requirement internships require at least 90 completed credit hours.';

            return ApiResponse::error($message, ['completed_credit_hours' => [$message]], 422);
        }
        $application = $this->applicationProcessor->apply($seeker, $post);

        if (! $application) {
            return ApiResponse::error('This job is closed or you have already applied.', ['job_post_id' => ['Application was not created.']], 409);
        }

        return ApiResponse::success((new ApplicationResource($application->load(['jobPost.company', 'jobPost.job.category'])))->resolve(), 'Application submitted successfully.', 201);
    }

}
