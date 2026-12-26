<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AcademicProfileRequest;
use App\Http\Resources\JobPostResource;
use App\Services\ElectiveRecommendationService;
use App\Services\OpportunityService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AcademicProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return ApiResponse::success($this->profileData($request->user()));
    }

    public function update(AcademicProfileRequest $request): JsonResponse
    {
        $student = $request->user();
        $student->update($request->validated());

        return ApiResponse::success($this->profileData($student->fresh()));
    }

    public function recommendations(
        Request $request,
        ElectiveRecommendationService $recommendations,
        OpportunityService $opportunities,
    ): JsonResponse {
        $student = $request->user()->load(['academicMajor', 'targetCareerPath']);
        if (! $student->academicMajor || ! $student->targetCareerPath) {
            return ApiResponse::error('Complete your academic profile first.', ['academic_profile' => ['Major and career path are required.']], 422);
        }

        $major = $student->academicMajor->code;
        $path = $student->targetCareerPath->slug;
        $internships = $opportunities->matching('internship_provider', null, $path)
            ->orderByDesc('created_at')->limit(10)->get();
        $courses = $opportunities->matching('course_provider', null, $path)->withRatings()
            ->where(function ($query): void {
                $query->where('course_fee_amount', 0)
                    ->orWhere(function ($query): void {
                        $query->where('course_fee_currency', 'JOD')->where('course_fee_amount', '<=', 50);
                    });
            })->orderBy('course_fee_amount')->limit(10)->get();

        $internshipItems = [];
        foreach ($internships as $post) {
            $internshipItems[] = (new JobPostResource($post))->resolve();
        }
        $courseItems = [];
        foreach ($courses as $post) {
            $courseItems[] = (new JobPostResource($post))->resolve();
        }

        return ApiResponse::success([
            'major' => $major,
            'career_path' => $path,
            'electives' => $recommendations->recommend($student),
            'internships' => $internshipItems,
            'low_cost_courses' => $courseItems,
        ]);
    }

    public function matches(Request $request, OpportunityService $opportunities): JsonResponse
    {
        $input = $request->validate([
            'opportunity_ids' => ['required', 'array', 'min:1', 'max:100'],
            'opportunity_ids.*' => ['required', 'integer', 'min:1', 'distinct'],
        ]);

        $student = $request->user()->load(['academicMajor', 'targetCareerPath']);
        $posts = $opportunities->matching(null, null, null)
            ->whereIn('post_id', $input['opportunity_ids'])->get()->keyBy('post_id');
        $items = [];

        foreach ($input['opportunity_ids'] as $id) {
            $post = $posts->get($id);
            if (! $post) {
                continue;
            }

            $requiredCourses = $post->required_academic_course_codes ?? [];
            $targetMajors = $post->target_major_codes ?? [];
            $targetPaths = $post->target_career_path_slugs ?? [];
            $available = $student->academicMajor && $student->targetCareerPath
                && is_array($student->completed_course_codes)
                && count($requiredCourses) > 0 && count($targetMajors) > 0 && count($targetPaths) > 0;

            if (! $available) {
                $items[] = ['opportunity_id' => $post->post_id, 'available' => false, 'score' => null];
                continue;
            }

            $completed = [];
            $missing = [];
            foreach ($requiredCourses as $code) {
                if (in_array($code, $student->completed_course_codes, true)) {
                    $completed[] = $code;
                } else {
                    $missing[] = $code;
                }
            }

            $pathPoints = in_array($student->targetCareerPath->slug, $targetPaths, true) ? 50 : 0;
            $coursePoints = round(count($completed) / count($requiredCourses) * 40, 2);
            $majorPoints = in_array($student->academicMajor->code, $targetMajors, true) ? 10 : 0;

            $items[] = [
                'opportunity_id' => $post->post_id,
                'available' => true,
                'score' => $pathPoints + $coursePoints + $majorPoints,
                'path_points' => $pathPoints,
                'course_points' => $coursePoints,
                'major_points' => $majorPoints,
                'completed_required_course_codes' => $completed,
                'missing_required_course_codes' => $missing,
            ];
        }

        return ApiResponse::success(['items' => $items]);
    }

    private function profileData($student): array
    {
        return [
            'major_id' => $student->major_id,
            'completed_credit_hours' => $student->completed_credit_hours,
            'completed_course_codes' => $student->completed_course_codes ?? [],
            'target_career_path_id' => $student->target_career_path_id,
        ];
    }
}
