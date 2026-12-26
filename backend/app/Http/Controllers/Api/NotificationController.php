<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\Application;
use App\Models\Company;
use App\Models\JobPost;
use App\Models\Seeker;
use App\Services\OpportunityService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'filter' => ['sometimes', 'in:all,unread'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $query = $request->user()->notifications();
        if (($filters['filter'] ?? 'all') === 'unread') {
            $query->whereNull('read_at');
        }
        $notifications = $query->orderByDesc('created_at')->orderByDesc('id')
            ->paginate($filters['per_page'] ?? 20);
        $ownedCourses = [];
        if ($request->user() instanceof Company && $request->user()->provider_type === 'course_provider') {
            $ids = $notifications->getCollection()->where('type', 'course_review_created')->pluck('data.opportunity_id');
            $ownedCourses = JobPost::where('company_id', $request->user()->getKey())
                ->where('post_type', 'course')->whereIn('post_id', $ids)->pluck('post_id')->all();
        }
        $items = $notifications->getCollection()->map(function ($notification) use ($request, $ownedCourses): array {
            return [
                'id' => $notification->id,
                'type' => $notification->type,
                'data' => $notification->data,
                'read_at' => $notification->read_at?->toIso8601String(),
                'created_at' => $notification->created_at?->toIso8601String(),
                'target_available' => $notification->type === 'course_review_created'
                    ? in_array($notification->data['opportunity_id'] ?? null, $ownedCourses, true)
                    : $this->targetAvailable($request, $notification->type, $notification->data),
            ];
        });

        return ApiResponse::success([
            'items' => $items,
            'unread_count' => $request->user()->unreadNotifications()->count(),
            'pagination' => [
                'current_page' => $notifications->currentPage(),
                'last_page' => $notifications->lastPage(),
                'per_page' => $notifications->perPage(),
                'total' => $notifications->total(),
            ],
        ]);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        return ApiResponse::success(['unread_count' => $request->user()->unreadNotifications()->count()]);
    }

    public function markRead(Request $request, string $id): JsonResponse
    {
        $notification = $request->user()->notifications()->findOrFail($id);
        $notification->markAsRead();

        return ApiResponse::success(['id' => $notification->id, 'read_at' => $notification->read_at]);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return ApiResponse::success(['unread_count' => 0]);
    }

    private function targetAvailable(Request $request, string $type, array $data): bool
    {
        $user = $request->user();
        if ($type === 'new_opportunity' && $user instanceof Seeker) {
            return app(OpportunityService::class)->matching(null, null, null)
                ->whereKey((int) ($data['opportunity_id'] ?? 0))->exists();
        }
        if ($type === 'verification_requested' && $user instanceof Admin) {
            return Company::query()->whereKey((int) ($data['company_id'] ?? 0))->exists();
        }
        if ($type === 'verification_decided' && $user instanceof Company) {
            return true;
        }
        if ($user instanceof Company && in_array($type, ['training_application', 'course_enrolled_provider'], true)) {
            return Application::query()->whereKey((int) ($data['application_id'] ?? 0))
                ->whereHas('jobPost', fn ($post) => $post->where('company_id', $user->getKey()))->exists();
        }
        if ($user instanceof Seeker && in_array($type, ['application_status', 'interview_updated', 'course_enrolled_student'], true)) {
            return Application::query()->whereKey((int) ($data['application_id'] ?? 0))
                ->where('seeker_id', $user->getKey())->exists();
        }

        return false;
    }
}
