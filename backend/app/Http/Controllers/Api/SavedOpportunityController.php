<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\JobPostResource;
use App\Services\OpportunityService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class SavedOpportunityController extends Controller
{
    public function index(Request $request, OpportunityService $opportunities): JsonResponse
    {
        $filters = $request->validate([
            'provider_type' => ['sometimes', Rule::in(['internship_provider', 'course_provider'])],
            'search' => ['sometimes', 'string', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $seekerId = $request->user()->seeker_id;
        $saved = DB::table('saved_jobs')->where('seeker_id', $seekerId);
        $savedCount = (clone $saved)->count();

        if (! empty($filters['provider_type']) || filled($filters['search'] ?? null)) {
            $matching = $opportunities->matching($filters['provider_type'] ?? null, null, null, $filters['search'] ?? null);
            $saved->whereIn('job_post_id', $matching->select('job_posts.post_id')->toBase());
        }

        $records = $saved->orderByDesc('created_at')->orderByDesc('id')->paginate($filters['per_page'] ?? 12);
        $ids = $records->pluck('job_post_id');
        $visible = $opportunities->matching(null, null, null)->withRatings()->whereIn('post_id', $ids)->get()->keyBy('post_id');
        $items = [];
        foreach ($records as $record) {
            $post = $visible->get($record->job_post_id);
            $items[] = [
                'job_post_id' => $record->job_post_id,
                'saved_at' => $record->created_at,
                'available' => $post !== null,
                'opportunity' => $post ? (new JobPostResource($post))->resolve() : null,
            ];
        }

        return ApiResponse::success([
            'items' => $items,
            'saved_count' => $savedCount,
            'pagination' => [
                'current_page' => $records->currentPage(),
                'last_page' => $records->lastPage(),
                'per_page' => $records->perPage(),
                'total' => $records->total(),
            ],
        ]);
    }

    public function save(Request $request, int $id, OpportunityService $opportunities): JsonResponse
    {
        $opportunities->matching(null, null, null)->findOrFail($id);

        DB::table('saved_jobs')->insertOrIgnore([
            'seeker_id' => $request->user()->seeker_id,
            'job_post_id' => $id,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return ApiResponse::success(['job_post_id' => $id, 'saved' => true]);
    }

    public function remove(Request $request, int $id): JsonResponse
    {
        DB::table('saved_jobs')
            ->where('seeker_id', $request->user()->seeker_id)
            ->where('job_post_id', $id)
            ->delete();

        return ApiResponse::success(['job_post_id' => $id, 'saved' => false]);
    }

    public function status(Request $request, OpportunityService $opportunities): JsonResponse
    {
        $data = $request->validate([
            'opportunity_ids' => ['required', 'array', 'max:100'],
            'opportunity_ids.*' => ['required', 'integer', 'min:1', 'distinct'],
        ]);

        $visibleIds = $opportunities->matching(null, null, null)
            ->whereIn('post_id', $data['opportunity_ids'])->pluck('post_id');
        $savedIds = DB::table('saved_jobs')->where('seeker_id', $request->user()->seeker_id)
            ->whereIn('job_post_id', $visibleIds)->pluck('job_post_id')->map(fn ($id) => (int) $id)->all();

        return ApiResponse::success(['saved_ids' => $savedIds]);
    }
}
