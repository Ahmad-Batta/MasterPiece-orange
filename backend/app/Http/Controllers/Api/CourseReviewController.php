<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Application;
use App\Models\CourseReview;
use App\Models\JobPost;
use App\Services\NotificationService;
use App\Services\OpportunityService;
use App\Support\ApiResponse;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Symfony\Component\HttpFoundation\StreamedResponse;

class CourseReviewController extends Controller
{
    public function __construct(private OpportunityService $opportunities) {}

    private function publicCourse(int $id): JobPost
    {
        return $this->opportunities->matching('course_provider', null, null)->findOrFail($id);
    }

    public function index(Request $request, int $id): JsonResponse
    {
        $course = $this->opportunities->matching('course_provider', null, null)->withRatings()->findOrFail($id);

        return $this->publishedList($request, $course);
    }

    public function avatar(string $token): StreamedResponse
    {
        try {
            $id = Crypt::decryptString($token);
        } catch (DecryptException) {
            abort(404);
        }

        $review = CourseReview::published()->where('share_profile', true)
            ->with('seeker:seeker_id,first name,last name,image_path,is_active')->findOrFail($id);
        $this->publicCourse($review->job_post_id);
        abort_unless($review->seeker?->is_active && $review->displayName() !== '', 404);

        $path = $review->avatarPath();
        $disk = Storage::disk('public');
        abort_unless($path && $disk->exists($path), 404);

        return $disk->response($path, 'avatar', [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function company(Request $request, int $id): JsonResponse
    {
        if ($request->user()->provider_type !== 'course_provider') {
            return ApiResponse::error('Course provider required.', [], 403);
        }
        $course = JobPost::withRatings()->where('post_type', 'course')
            ->where('company_id', $request->user()->getKey())->findOrFail($id);

        return $this->publishedList($request, $course);
    }

    private function publishedList(Request $request, JobPost $course): JsonResponse
    {
        $counts = $course->publishedReviews()->selectRaw('rating, count(*) as total')
            ->groupBy('rating')->pluck('total', 'rating');
        $distribution = [];
        for ($stars = 1; $stars <= 5; $stars++) {
            $distribution[$stars] = (int) ($counts[$stars] ?? 0);
        }

        return $this->reviewPage($request, $course->publishedReviews()->getQuery(), [
            'course_title' => $course->title,
            'average_rating' => $course->average_rating === null ? null : round((float) $course->average_rating, 2),
            'reviews_count' => (int) $course->reviews_count,
            'distribution' => $distribution,
        ]);
    }

    public function admin(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'search' => ['sometimes', 'string', 'max:100'],
            'job_post_id' => ['sometimes', 'integer', 'min:1'],
            'rating' => ['sometimes', 'integer', 'between:1,5'],
            'visibility' => ['sometimes', 'in:visible,hidden'],
        ]);

        $reviews = CourseReview::with('jobPost:post_id,title')
            ->addSelect(['verified_enrollment' => CourseReview::confirmedEnrollment()->selectRaw('1')->limit(1)])
            ->whereHas('jobPost', fn ($post) => $post->where('post_type', 'course'));
        if (isset($filters['search'])) {
            $term = '%'.$filters['search'].'%';
            $reviews->where(function ($query) use ($term): void {
                $query->where('comment', 'like', $term)
                    ->orWhereHas('jobPost', fn ($post) => $post->where('title', 'like', $term));
            });
        }
        if (isset($filters['job_post_id'])) {
            $reviews->where('job_post_id', $filters['job_post_id']);
        }
        if (isset($filters['rating'])) {
            $reviews->where('rating', $filters['rating']);
        }
        if (isset($filters['visibility'])) {
            $reviews->where('is_visible', $filters['visibility'] === 'visible');
        }

        return $this->reviewPage($request, $reviews, [], true);
    }

    private function reviewPage(Request $request, Builder $reviews, array $summary, bool $admin = false): JsonResponse
    {
        $request->validate(['page' => ['sometimes', 'integer', 'between:1,1000000']]);
        $page = $reviews->with('seeker:seeker_id,first name,last name,image_path,is_active')
            ->latest()->orderByDesc('id')->paginate(10);
        // Provider and moderation lists may also contain closed courses.
        $sharedCourses = $page->getCollection()->where('share_profile', true)->pluck('job_post_id');
        $publicCourses = $this->opportunities->matching('course_provider', null, null)
            ->whereIn('post_id', $sharedCourses)->pluck('post_id');
        $items = [];
        foreach ($page as $review) {
            $verified = ! $admin || (bool) $review->verified_enrollment;
            $share = $review->share_profile && $review->is_visible && $verified
                && $review->seeker?->is_active && $publicCourses->contains($review->job_post_id);
            $name = $share ? $review->displayName() : '';
            $avatar = null;
            if ($name !== '' && $review->avatarPath()) {
                $avatar = URL::temporarySignedRoute('api.course-reviews.avatar', now()->addMinutes(15), [
                    'token' => Crypt::encryptString((string) $review->id),
                ]);
            }
            $item = [
                'reviewer' => $name,
                'reviewer_image_url' => $avatar,
                'verified_enrollment' => $verified,
                'rating' => $review->rating,
                'comment' => $review->comment,
                'created_at' => $review->created_at->toIso8601String(),
            ];
            if ($admin) {
                $item['id'] = $review->id;
                $item['course_title'] = $review->jobPost->title;
                $item['job_post_id'] = $review->job_post_id;
                $item['is_visible'] = $review->is_visible;
            }
            $items[] = $item;
        }

        return ApiResponse::success($summary + [
            'items' => $items,
            'pagination' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'total' => $page->total(),
                'per_page' => $page->perPage(),
            ],
        ]);
    }

    public function moderate(Request $request, int $reviewId): JsonResponse
    {
        $input = $request->validate(['is_visible' => ['required', 'boolean']]);
        $review = CourseReview::whereHas('jobPost', fn ($post) => $post->where('post_type', 'course'))
            ->findOrFail($reviewId);
        $review->is_visible = $input['is_visible'];
        $review->save();

        return ApiResponse::success(['is_visible' => $review->is_visible]);
    }

    private function enrolled(int $studentId, int $id): bool
    {
        return Application::confirmedCourseEnrollment()
            ->where('applications.seeker_id', $studentId)
            ->where('applications.job_post_id', $id)->exists();
    }

    private function ownReview(Request $request, int $id): Builder
    {
        return CourseReview::where('seeker_id', $request->user()->getKey())->where('job_post_id', $id);
    }

    public function mine(Request $request, int $id): JsonResponse
    {
        $eligible = $this->enrolled($request->user()->getKey(), $id);
        // Only an enrolled student can still read their own review after closure.
        $closed = $eligible && JobPost::whereKey($id)->where('status', 'closed')->exists();
        if (! $closed) {
            $this->publicCourse($id);
        }

        return ApiResponse::success([
            'eligible' => $eligible,
            'review' => $this->ownReview($request, $id)->first(['rating', 'comment', 'is_visible', 'share_profile', 'created_at']),
        ]);
    }

    public function store(Request $request, int $id, NotificationService $notifications): JsonResponse
    {
        $input = $this->validatedReview($request);
        $input['share_profile'] = true;

        return DB::transaction(function () use ($request, $id, $notifications, $input): JsonResponse {
            $course = $this->opportunities->matching('course_provider', null, null)
                ->lockForUpdate()->findOrFail($id);
            $studentId = $request->user()->getKey();
            if (! $this->enrolled($studentId, $id)) {
                return ApiResponse::error('Confirmed enrollment required.', [], 403);
            }
            if ($this->ownReview($request, $id)->exists()) {
                return ApiResponse::error('Already reviewed.', [], 409);
            }

            CourseReview::create($input + ['job_post_id' => $id, 'seeker_id' => $studentId]);
            $notifications->courseReviewed($course);

            return ApiResponse::success([], 'Review created.', 201);
        });
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $this->publicCourse($id);
        $review = $this->ownReview($request, $id)->firstOrFail();
        if (! $this->enrolled($request->user()->getKey(), $id)) {
            return ApiResponse::error('Confirmed enrollment required.', [], 403);
        }
        $review->update($this->validatedReview($request));

        return ApiResponse::success();
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        JobPost::where('post_type', 'course')->findOrFail($id);
        $this->ownReview($request, $id)->firstOrFail()->delete();

        return ApiResponse::success();
    }

    private function validatedReview(Request $request): array
    {
        return $request->validate([
            'rating' => ['required', 'numeric', 'integer', 'between:1,5'],
            'comment' => ['nullable', 'string', 'max:1000'],
            // An ordinary edit must never change a previous review's privacy.
            'share_profile' => ['sometimes', 'boolean', 'accepted'],
        ]);
    }
}
