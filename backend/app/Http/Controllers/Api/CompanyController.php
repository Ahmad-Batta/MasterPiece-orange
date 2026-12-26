<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\JobPostRequest;
use App\Http\Requests\UpdateApplicationStatusRequest;
use App\Http\Requests\UpdateCompanyProfileRequest;
use App\Http\Requests\WriteJobDescriptionRequest;
use App\Http\Resources\ApplicationResource;
use App\Http\Resources\CompanyResource;
use App\Http\Resources\JobPostResource;
use App\Services\AIInsightsService;
use App\Services\CompanyAnalyticsService;
use App\Services\CompanyService;
use App\Services\EmailOtpService;
use App\Services\JobService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class CompanyController extends Controller
{
    public function __construct(
        private readonly CompanyService $companyService,
        private readonly JobService $jobService,
        private readonly AIInsightsService $insightsService,
    ) {}

    public function profile(Request $request): JsonResponse
    {
        return ApiResponse::success((new CompanyResource($this->companyService->profile($request->user())))->resolve());
    }

    public function updateProfile(UpdateCompanyProfileRequest $request): JsonResponse
    {
        $previousEmail = $request->user()->email;
        $company = $this->companyService->updateProfile($request->user(), $request->validated());
        if (strcasecmp((string) $previousEmail, (string) $company->email) !== 0) {
            app(EmailOtpService::class)->markPending($company);
        }

        return ApiResponse::success((new CompanyResource($company))->resolve(), 'Company profile updated successfully.');
    }

    public function requestVerification(Request $request): JsonResponse
    {
        $company = $this->companyService->requestVerification($request->user());

        return ApiResponse::success((new CompanyResource($company))->resolve(), 'Verification request submitted.');
    }

    public function stats(Request $request): JsonResponse
    {
        return ApiResponse::success($this->companyService->stats($request->user()));
    }

    public function analytics(Request $request, CompanyAnalyticsService $analytics): JsonResponse
    {
        $filters = validator($request->query(), [
            'period' => ['sometimes', 'string', Rule::in(['7', '30', '90', 'all'])],
        ])->validate();

        return ApiResponse::success($analytics->summary($request->user(), $filters['period'] ?? '30'));
    }

    public function uploadLogo(Request $request): JsonResponse
    {
        $request->validate(['image' => 'required|image|mimes:jpg,jpeg,png,webp|max:2048']);
        $company = $this->companyService->uploadLogo($request->user(), $request->file('image'));

        return ApiResponse::success((new CompanyResource($company))->resolve(), 'Company logo updated.');
    }

    public function uploadVerificationDocument(Request $request): JsonResponse
    {
        $request->validate(['document' => 'required|file|mimes:pdf,jpg,jpeg,png|max:5120']);
        $company = $this->companyService->uploadVerificationDocument($request->user(), $request->file('document'));

        return ApiResponse::success((new CompanyResource($company))->resolve(), 'Verification document uploaded.');
    }

    public function indexJobs(Request $request): JsonResponse
    {
        $jobs = $this->jobService->companyJobs($request->user());
        $items = $jobs->getCollection()->map(fn ($post) => (new JobPostResource($post))->resolve())->all();

        return ApiResponse::success([
            'items' => $items,
            'pagination' => ['current_page' => $jobs->currentPage(), 'last_page' => $jobs->lastPage(), 'per_page' => $jobs->perPage(), 'total' => $jobs->total()],
        ]);
    }

    public function writeJobDescription(WriteJobDescriptionRequest $request): JsonResponse
    {
        return ApiResponse::success($this->insightsService->writeJobDescription($request->user(), $request->validated()));
    }

    public function storeJob(JobPostRequest $request): JsonResponse
    {
        $post = $this->jobService->createPost($request->user(), $request->validated());

        return ApiResponse::success((new JobPostResource($post))->resolve(), 'Job post created successfully.', 201);
    }

    public function updateJob(JobPostRequest $request, int $id): JsonResponse
    {
        $post = $this->jobService->updatePost($request->user(), $id, $request->validated());

        return ApiResponse::success((new JobPostResource($post))->resolve(), 'Job post updated successfully.');
    }

    public function deleteJob(Request $request, int $id): JsonResponse
    {
        $result = $this->jobService->deletePost($request->user(), $id);
        $message = $result['closed'] ? 'Job post closed to preserve application history.' : 'Job post deleted successfully.';

        return ApiResponse::success($result, $message);
    }

    public function applicants(Request $request, int $id): JsonResponse
    {
        $filters = $request->validate([
            'sort' => ['sometimes', Rule::in(['match_score', 'latest'])],
            'status' => ['sometimes', 'string', 'max:50'],
        ]);
        $applications = $this->jobService->applicants($request->user(), $id, $filters);
        $items = $applications->getCollection()->map(fn ($application) => (new ApplicationResource($application))->resolve())->all();

        return ApiResponse::success([
            'items' => $items,
            'pagination' => ['current_page' => $applications->currentPage(), 'last_page' => $applications->lastPage(), 'per_page' => $applications->perPage(), 'total' => $applications->total()],
        ]);
    }

    public function updateApplicationStatus(UpdateApplicationStatusRequest $request, int $id): JsonResponse
    {
        $application = $this->jobService->updateApplicationStatus($request->user(), $id, $request->validated());

        return ApiResponse::success((new ApplicationResource($application))->resolve(), 'Application status updated.');
    }

    public function applicantDetails(Request $request, int $id): JsonResponse
    {
        $application = $this->jobService->applicantDetails($request->user(), $id);
        $seeker = $application->seeker;
        $skills = json_decode($seeker->skills ?? '[]', true);
        if (! is_array($skills)) {
            $skills = array_filter(array_map('trim', explode(',', $seeker->skills ?? '')));
        }
        $data = (new ApplicationResource($application))->resolve();
        $data['candidate_profile'] = [
            'name' => trim($seeker->{'first name'}.' '.$seeker->{'last name'}),
            'email' => $seeker->email,
            'headline' => $seeker->headline,
            'major' => $seeker->major,
            'academic_major' => $seeker->academicMajor ? [
                'name_ar' => $seeker->academicMajor->name_ar,
                'name_en' => $seeker->academicMajor->name_en,
            ] : null,
            'career_path' => $seeker->targetCareerPath ? [
                'name_ar' => $seeker->targetCareerPath->name_ar,
                'name_en' => $seeker->targetCareerPath->name_en,
            ] : null,
            'city' => $seeker->city ?? $seeker->location,
            'phone' => $seeker->phone ?? $seeker->Phone_number,
            'university_id' => $seeker->university_id,
            'skills' => array_values($skills),
            'bio' => $seeker->biography,
            'linkedin_url' => $seeker->linkedin_url ?? $seeker->{'linkedIn url'},
            'github_url' => $seeker->github_url,
            'portfolio_url' => $seeker->portfolio_url,
            'image_url' => $seeker->imageUrl(),
        ];
        $data['application_responses'] = [];

        return ApiResponse::success($data);
    }
}
