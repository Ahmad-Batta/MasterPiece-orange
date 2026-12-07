<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\SeekerImageRequest;
use App\Http\Requests\UpdateSeekerProfileRequest;
use App\Http\Resources\ApplicationResource;
use App\Http\Resources\SeekerResource;
use App\Models\Seeker;
use App\Services\CandidateService;
use App\Services\EmailOtpService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CandidateController extends Controller
{
    public function __construct(private readonly CandidateService $candidateService) {}

    public function profile(Request $request): JsonResponse
    {
        /** @var Seeker $seeker */
        $seeker = $this->candidateService->profile($request->user());

        return ApiResponse::success((new SeekerResource($seeker))->resolve());
    }

    public function updateProfile(UpdateSeekerProfileRequest $request): JsonResponse
    {
        $previousEmail = $request->user()->email;
        $seeker = $this->candidateService->updateProfile($request->user(), $request->validated());
        if (strcasecmp((string) $previousEmail, (string) $seeker->email) !== 0) {
            app(EmailOtpService::class)->markPending($seeker);
        }

        return ApiResponse::success((new SeekerResource($seeker))->resolve(), 'Profile updated successfully.');
    }

    public function uploadImage(SeekerImageRequest $request): JsonResponse
    {
        $seeker = $this->candidateService->uploadImage($request->user(), $request->file('image'));

        return ApiResponse::success((new SeekerResource($seeker))->resolve(), 'Profile image updated successfully.');
    }

    public function applications(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'status' => ['sometimes', 'string', 'max:50'],
            'job_post_ids' => ['sometimes', 'array', 'min:1', 'max:15'],
            'job_post_ids.*' => ['required', 'integer', 'min:1', 'distinct'],
        ]);
        $applications = $this->candidateService->applications($request->user(), $filters);
        $items = $applications->getCollection()->map(fn ($application) => (new ApplicationResource($application))->resolve())->all();

        return ApiResponse::success([
            'items' => $items,
            'pagination' => ['current_page' => $applications->currentPage(), 'last_page' => $applications->lastPage(), 'per_page' => $applications->perPage(), 'total' => $applications->total()],
            ...(! isset($filters['job_post_ids']) ? ['summary' => $this->candidateService->applicationSummary($request->user())] : []),
        ]);
    }
}
