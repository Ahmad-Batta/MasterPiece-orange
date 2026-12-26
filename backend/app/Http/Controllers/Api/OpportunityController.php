<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\JobPostResource;
use App\Http\Resources\PublicCompanyResource;
use App\Models\Company;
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
            'company_id' => ['sometimes', 'integer', 'min:1'],
            'search' => ['sometimes', 'string', 'max:100'],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $posts = $opportunities->matching(
            $filters['provider_type'] ?? null,
            $filters['major'] ?? null,
            $filters['career_path'] ?? null,
            $filters['search'] ?? null,
        )->withRatings()->when(isset($filters['company_id']), function ($query) use ($filters): void {
            $query->where('company_id', $filters['company_id']);
        })->orderByDesc('is_featured')->orderByDesc('created_at')->orderByDesc('post_id')->paginate($filters['per_page'] ?? 15);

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

    public function company(int $id): JsonResponse
    {
        $company = Company::query()
            ->where('verification_status', 'verified')
            ->where('is_active', true)
            ->findOrFail($id);

        return ApiResponse::success((new PublicCompanyResource($company))->resolve());
    }

    public function show(int $id, OpportunityService $opportunities): JsonResponse
    {
        $post = $opportunities->matching(null, null, null)->withRatings()->findOrFail($id);

        return ApiResponse::success((new JobPostResource($post))->resolve());
    }
}
