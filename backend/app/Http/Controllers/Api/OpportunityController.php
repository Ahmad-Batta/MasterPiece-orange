<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\JobPostResource;
use App\Services\OpportunityService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class OpportunityController extends Controller
{
    public function index(Request $request, OpportunityService $opportunities): JsonResponse
    {
        $filters = $request->validate([
            'provider_type' => ['sometimes', Rule::in(['internship_provider', 'course_provider'])],
            'major' => ['sometimes', Rule::exists('majors', 'code')],
            'career_path' => ['sometimes', Rule::exists('career_paths', 'slug')],
        ]);

        $posts = $opportunities->matching(
            $filters['provider_type'] ?? null,
            $filters['major'] ?? null,
            $filters['career_path'] ?? null,
        )->orderByDesc('created_at')->orderByDesc('post_id')->paginate(15);

        $items = [];
        foreach ($posts as $post) {
            $items[] = (new JobPostResource($post))->resolve();
        }

        return ApiResponse::success([
            'items' => $items,
            'pagination' => [
                'current_page' => $posts->currentPage(),
                'last_page' => $posts->lastPage(),
                'per_page' => $posts->perPage(),
                'total' => $posts->total(),
            ],
        ]);
    }
}
