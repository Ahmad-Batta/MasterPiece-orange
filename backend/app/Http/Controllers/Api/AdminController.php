<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\VerifyCompanyRequest;
use App\Http\Resources\CompanyResource;
use App\Http\Resources\JobPostResource;
use App\Http\Resources\SeekerResource;
use App\Models\Admin;
use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\JobPost;
use App\Models\Seeker;
use App\Services\AdminService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminController extends Controller
{
    public function __construct(private readonly AdminService $adminService) {}

    public function stats(): JsonResponse
    {
        return ApiResponse::success($this->adminService->stats());
    }

    public function verifications(): JsonResponse
    {
        $companies = $this->adminService->verificationQueue();
        $items = $companies->getCollection()->map(fn (Company $company) => (new CompanyResource($company))->resolve())->all();

        return ApiResponse::success([
            'items' => $items,
            'pagination' => ['current_page' => $companies->currentPage(), 'last_page' => $companies->lastPage(), 'per_page' => $companies->perPage(), 'total' => $companies->total()],
        ]);
    }

    public function verifyCompany(VerifyCompanyRequest $request, int $id): JsonResponse
    {
        $company = Company::query()->findOrFail($id);
        $company = $this->adminService->verifyCompany($company, $request->validated('verification_status'));

        return ApiResponse::success((new CompanyResource($company))->resolve(), 'Company verification status updated.');
    }

    public function downloadVerificationDocument(int $id): StreamedResponse
    {
        $path = Company::query()->findOrFail($id)->verification_document_path;
        $disk = Storage::disk('local');
        abort_unless($path && str_starts_with($path, 'company-verification/'.$id.'/') && $disk->exists($path), 404);

        return $disk->download($path, 'verification-document.'.pathinfo($path, PATHINFO_EXTENSION), [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function users(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'search' => ['sometimes', 'string', 'max:150'], 'role' => ['sometimes', 'in:seeker,company,admin'],
            'verification_status' => ['sometimes', 'in:unverified,pending,verified'],
            'provider_type' => ['sometimes', 'in:internship_provider,course_provider'],
            'status' => ['sometimes', 'in:active,inactive,1,0'], 'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);
        $filters['status'] = isset($filters['status']) ? (string) ((int) in_array($filters['status'], ['active', '1'], true)) : null;

        return ApiResponse::success($this->paginated($this->adminService->users($filters)));
    }

    public function userDetails(Request $request, string $role, int $id): JsonResponse
    {
        $class = ['admin' => Admin::class, 'seeker' => Seeker::class, 'company' => Company::class][$role];
        $user = $class::query()->findOrFail($id);
        $details = $this->userSummary($user, $role);
        if ($role === 'company') {
            $filters = $request->validate([
                'jobs_page' => ['sometimes', 'integer', 'min:1'],
                'jobs_per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
            ]);
            $profile = (new CompanyResource($user))->resolve();
            $details += $profile;
            $details['description'] = $user->description;
            $details['is_active'] = (bool) $user->is_active;
            $details['joined_at'] = $user->created_at;
            $details['job_posts_summary'] = [
                'total' => $user->jobPosts()->count(),
                'active' => $user->jobPosts()->where('status', 'active')->count(),
                'closed' => $user->jobPosts()->where('status', 'closed')->count(),
                'recent' => $user->jobPosts()->orderByDesc('created_at')->orderByDesc('post_id')->limit(5)
                    ->get(['post_id', 'title', 'status', 'created_at'])
                    ->map(fn (JobPost $post): array => ['id' => $post->post_id, 'title' => $post->title, 'status' => $post->status, 'created_at' => $post->created_at])->all(),
            ];
            $posts = $user->jobPosts()->with(['category', 'job.category'])
                ->withCount(['applications' => fn ($items) => $items->countable()])
                ->orderByDesc('created_at')->orderByDesc('post_id')
                ->paginate($filters['jobs_per_page'] ?? 10, ['*'], 'jobs_page', $filters['jobs_page'] ?? 1);
            $details['job_posts'] = $this->paginated($posts, fn (JobPost $post): array => [
                'id' => $post->post_id,
                'title' => $post->title,
                ...$post->opportunityMedia(),
                'category' => $post->category?->category_name ?? $post->job?->category?->category_name,
                'job_type' => $post->job?->job_type,
                'location' => $post->location ?? $post->job?->location ?? $user->location,
                'salary_min' => $post->salary_min,
                'salary_max' => $post->salary_max,
                'status' => $post->status,
                'applicants_count' => $post->applications_count,
                'created_at' => $post->created_at,
            ]);
            $details['company_profile'] = $profile;
        } elseif ($role === 'seeker') {
            $filters = $request->validate([
                'applications_page' => ['sometimes', 'integer', 'min:1'],
                'applications_per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
            ]);
            $profile = (new SeekerResource($user->load('category')))->resolve();
            $details += $profile;
            $details['role'] = 'seeker';
            $details['is_active'] = (bool) $user->is_active;
            $details['joined_at'] = $user->{'created at'};
            $applications = $user->applications()->with(['jobPost.company', 'job.company'])
                ->orderByDesc('applied_at')->orderByDesc('application_id')
                ->paginate($filters['applications_per_page'] ?? 10, ['*'], 'applications_page', $filters['applications_page'] ?? 1);
            $details['applications_count'] = $applications->total();
            $details['applications'] = $this->paginated($applications, fn (Application $application): array => [
                    'id' => $application->application_id,
                    'job_title' => $application->jobPost?->title ?? $application->job?->title,
                    'company_name' => $application->jobPost?->company?->company_name ?? $application->job?->company?->company_name,
                    'status' => $application->status,
                    'applied_at' => $application->applied_at,
                    'interview_date' => $application->interview_date,
                    'interview_link' => $application->interview_link,
                    'company_notes' => $application->company_notes,
                ]);
        }

        return ApiResponse::success($details);
    }

    public function subscriptions(Request $request): JsonResponse
    {
        $filters = $request->validate(['role' => ['sometimes', 'in:seeker,company'], 'provider_type' => ['sometimes', 'in:internship_provider,course_provider'], 'search' => ['sometimes', 'string', 'max:150'], 'per_page' => ['sometimes', 'integer', 'min:1', 'max:100']]);

        return ApiResponse::success($this->paginated($this->adminService->subscriptions($filters)));
    }

    public function createUser(Request $request): JsonResponse
    {
        $data = $request->validate([
            'role' => ['required', 'in:seeker,company'], 'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'], 'password' => ['required', 'string', \Illuminate\Validation\Rules\Password::min(8)->letters()->mixedCase()->numbers()->symbols()],
            'industry' => ['sometimes', 'nullable', 'string', 'max:100'], 'description' => ['sometimes', 'nullable', 'string'],
            'location' => ['sometimes', 'nullable', 'string', 'max:100'], 'category_id' => ['sometimes', 'nullable', 'integer', 'exists:categories,category_id'],
            'major' => ['sometimes', 'nullable', 'string', 'max:100'],
            'provider_type' => ['required_if:role,company', 'in:internship_provider,course_provider'],
        ]);
        if ($this->emailExists($data['email'])) {
            return ApiResponse::error('The email has already been taken.', ['email' => ['The email has already been taken.']], 422);
        }

        $user = DB::transaction(function () use ($data) {
            if ($data['role'] === 'seeker') {
                $names = preg_split('/\s+/', trim($data['name']), 2);

                return Seeker::query()->create([
                    'first name' => $names[0], 'last name' => $names[1] ?? '', 'email' => $data['email'],
                    'hashed password' => '', 'password' => Hash::make($data['password']), 'headline' => '', 'biography' => '',
                    'linkedIn url' => '', 'skills' => '[]', 'location' => $data['location'] ?? '',
                    'major' => $data['major'] ?? '', 'category_id' => $data['category_id'] ?? null,
                ]);
            }

            return Company::query()->create([
                'company_name' => $data['name'], 'email' => $data['email'], 'password' => Hash::make($data['password']),
                'industry' => $data['industry'] ?? '', 'description' => $data['description'] ?? '', 'location' => $data['location'] ?? '',
                'verification_status' => 'unverified', 'is_active' => true, 'provider_type' => $data['provider_type'],
            ]);
        });

        return ApiResponse::success($this->userSummary($user, $data['role']), 'User created.', 201);
    }

    public function updateUser(Request $request, int $id): JsonResponse
    {
        if (in_array($request->input('role'), ['seeker', 'company'], true)) {
            $role = $request->input('role');
            $data = $request->validate([
                'role' => ['required', 'in:seeker,company'],
                'status' => ['sometimes', 'in:active,inactive'],
                'is_active' => ['sometimes', 'boolean'],
                'name' => ['prohibited'], 'email' => ['prohibited'], 'password' => ['prohibited'],
                'location' => ['prohibited'], 'major' => ['prohibited'], 'category_id' => ['prohibited'],
                'biography' => ['prohibited'], 'skills' => ['prohibited'],
                'linkedin_url' => ['prohibited'], 'github_url' => ['prohibited'],
                'industry' => ['prohibited'], 'description' => ['prohibited'], 'website' => ['prohibited'],
                'culture' => ['prohibited'], 'logo_url' => ['prohibited'], 'verification_status' => ['prohibited'],
            ]);
            $account = ($role === 'seeker' ? Seeker::class : Company::class)::query()->findOrFail($id);
            $active = $data['is_active'] ?? (isset($data['status']) ? $data['status'] === 'active' : null);
            if ($active === null) {
                return ApiResponse::error('Only account status can be updated.', ['status' => ['Choose active or inactive.']], 422);
            }
            $updated = $this->adminService->updateAccount($account, ['is_active' => $active], $request->user());

            return ApiResponse::success($this->userSummary($updated, $role), 'User status updated.');
        }
        $data = $request->validate([
            'role' => ['required', 'in:seeker,company,admin'], 'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'email', 'max:255'], 'password' => ['sometimes', 'string', \Illuminate\Validation\Rules\Password::min(8)->letters()->mixedCase()->numbers()->symbols()],
            'is_active' => ['sometimes', 'boolean'], 'status' => ['sometimes', 'in:active,inactive'],
            'industry' => ['sometimes', 'nullable', 'string', 'max:100'], 'description' => ['sometimes', 'nullable', 'string'],
            'location' => ['sometimes', 'nullable', 'string', 'max:100'], 'major' => ['sometimes', 'nullable', 'string', 'max:100'],
            'category_id' => ['sometimes', 'nullable', 'integer', 'exists:categories,category_id'],
        ]);
        $data += $request->validate([
            'website' => ['sometimes', 'nullable', 'url:http,https', 'max:255'],
            'biography' => ['sometimes', 'nullable', 'string', 'max:10000'],
            'skills' => ['sometimes', 'array', 'max:100'], 'skills.*' => ['string', 'max:100'],
            'linkedin_url' => ['sometimes', 'nullable', 'url:http,https', 'max:255'],
            'github_url' => ['sometimes', 'nullable', 'url:http,https', 'max:255'],
        ]);
        $role = $data['role'];
        unset($data['role']);
        $class = ['seeker' => Seeker::class, 'company' => Company::class, 'admin' => Admin::class][$role];
        $user = $class::query()->findOrFail($id);
        if (isset($data['email']) && $data['email'] !== $user->email && $this->emailExists($data['email'])) {
            return ApiResponse::error('The email has already been taken.', ['email' => ['The email has already been taken.']], 422);
        }
        if ($role === 'admin' && (mb_strlen($data['name'] ?? $user->username) > 50 || mb_strlen($data['email'] ?? $user->email) > 50)) {
            return ApiResponse::error('Administrator fields exceed their storage limits.', ['name' => ['Maximum 50 characters.'], 'email' => ['Maximum 50 characters.']]);
        }
        if ($role === 'seeker' && isset($data['name'])) {
            $names = preg_split('/\s+/', trim($data['name']), 2);
            if (mb_strlen($names[0]) > 50 || mb_strlen($names[1] ?? '') > 50) {
                return ApiResponse::error('Name is too long.', ['name' => ['Each name part must be at most 50 characters.']]);
            }
        }
        if ($role === 'seeker' && mb_strlen($data['location'] ?? '') > 50) {
            return ApiResponse::error('Location is too long.', ['location' => ['Maximum 50 characters.']]);
        }
        $active = $data['is_active'] ?? (isset($data['status']) ? $data['status'] === 'active' : null);
        unset($data['status'], $data['is_active']);
        $updates = [];
        if (isset($data['password'])) {
            $updates['password'] = Hash::make($data['password']);
        }
        if (isset($data['email'])) {
            $updates['email'] = $data['email'];
        }
        if ($active !== null) {
            $updates['is_active'] = $active;
        }
        if ($role === 'seeker') {
            if (isset($data['name'])) {
                $parts = preg_split('/\s+/', trim($data['name']), 2);
                $updates['first name'] = $parts[0];
                $updates['last name'] = $parts[1] ?? '';
            }
            foreach (['location', 'major', 'category_id', 'biography', 'linkedin_url', 'github_url'] as $field) {
                if (array_key_exists($field, $data)) {
                    $updates[$field] = $data[$field];
                }
            }
        } elseif ($role === 'company') {
            if (isset($data['name'])) {
                $updates['company_name'] = $data['name'];
            }
            foreach (['location', 'industry', 'description', 'website'] as $field) {
                if (array_key_exists($field, $data)) {
                    $updates[$field] = $data[$field];
                }
            }
        } else {
            if (isset($data['name'])) {
                $updates['username'] = $data['name'];
            }
        }
        if ($role === 'seeker' && array_key_exists('skills', $data)) {
            $updates['skills'] = json_encode($data['skills'] ?? []);
        }
        foreach (['industry', 'description', 'location', 'biography', 'major'] as $field) {
            if (array_key_exists($field, $updates) && $updates[$field] === null) {
                $updates[$field] = '';
            }
        }
        if (isset($updates['name'])) {
            unset($updates['name']);
        }
        $user = $this->adminService->updateAccount($user, $updates, $request->user());

        return ApiResponse::success($this->userSummary($user->fresh(), $role), 'User updated.');
    }

    public function deactivateUser(Request $request, string $role, int $id): JsonResponse
    {
        $user = $this->adminService->deactivateUser($role, $id, $request->user());

        return ApiResponse::success(['id' => $user->getKey(), 'role' => $role, 'is_active' => false], 'Account deactivated.');
    }

    public function jobPosts(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'search' => ['sometimes', 'string', 'max:150'], 'status' => ['sometimes', 'in:active,closed'],
            'category_id' => ['sometimes', 'integer', 'exists:categories,category_id'], 'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'provider_type' => ['sometimes', 'in:internship_provider,course_provider'],
            'specialization' => ['sometimes', 'in:ai,cs,se,cyber,data_ml,cis'],
        ]);
        $posts = $this->adminService->jobPosts($filters);
        $items = $posts->getCollection()->map(function (JobPost $post): array {
            $item = (new JobPostResource($post))->resolve();
            $item['provider_type'] = $post->company?->provider_type;

            return $item;
        })->all();

        return ApiResponse::success([
            'items' => $items,
            'pagination' => ['current_page' => $posts->currentPage(), 'last_page' => $posts->lastPage(), 'per_page' => $posts->perPage(), 'total' => $posts->total()],
        ]);
    }

    public function jobPostDetails(Request $request, int $id): JsonResponse
    {
        $filters = $request->validate([
            'applicants_page' => ['sometimes', 'integer', 'min:1'],
            'applicants_per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],
        ]);

        $post = JobPost::query()->with(['company', 'category', 'job.category'])->findOrFail($id);
        $applications = $post->applications()->countable()->with('seeker')
            ->orderByDesc('applied_at')->orderByDesc('application_id')
            ->paginate($filters['applicants_per_page'] ?? 10, ['*'], 'applicants_page', $filters['applicants_page'] ?? 1);

        $applicantItems = [];
        foreach ($applications as $application) {
            $seeker = $application->seeker;
            $applicantItems[] = [
                'id' => $application->application_id,
                'seeker' => [
                    'id' => $seeker?->seeker_id,
                    'name' => $seeker ? trim($seeker->{'first name'}.' '.$seeker->{'last name'}) : null,
                ],
                'status' => $application->status,
                'applied_at' => $application->applied_at,
            ];
        }

        $skills = json_decode($post->job?->required_skills ?? '[]', true);
        if (! is_array($skills)) {
            $skills = [];
        }

        $company = $post->company;
        $details = [
            'id' => $post->post_id,
            'job_id' => $post->job_id,
            'category_id' => $post->category_id ?? $post->job?->category_id,
            'title' => $post->title,
            'description' => $post->content,
            ...$post->opportunityMedia(),
            'requirements' => $skills,
            'required_skills' => $skills,
            'responsibilities' => null,
            'benefits' => null,
            'specialization' => $post->category?->category_name ?? $post->job?->category?->category_name,
            'job_type' => $post->job?->job_type,
            'work_mode' => null,
            'experience_level' => $post->experience_level,
            'location' => $post->location ?? $post->job?->location ?? $company?->location,
            'salary_min' => $post->salary_min,
            'salary_max' => $post->salary_max,
            'currency' => null,
            'status' => $post->status,
            'created_at' => $post->created_at,
            'updated_at' => null,
            'applicants_count' => $applications->total(),
            'company' => [
                'id' => $company?->company_id,
                'name' => $company?->company_name,
                'provider_type' => $company?->provider_type,
                'logo_url' => $company?->logo_url,
                'verification_status' => $company?->verification_status,
                'account_status' => $company?->is_active ? 'active' : 'inactive',
            ],
            'applicants' => [
                'items' => $applicantItems,
                'pagination' => [
                    'current_page' => $applications->currentPage(),
                    'last_page' => $applications->lastPage(),
                    'per_page' => $applications->perPage(),
                    'total' => $applications->total(),
                ],
            ],
        ];

        return ApiResponse::success($details);
    }

    public function updateJobPost(Request $request, int $id): JsonResponse
    {
        $data = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'], 'description' => ['sometimes', 'string'],
            'category_id' => ['sometimes', 'integer', 'exists:categories,category_id'], 'location' => ['sometimes', 'nullable', 'string', 'max:100'],
            'salary_min' => ['sometimes', 'nullable', 'numeric', 'min:0'], 'salary_max' => ['sometimes', 'nullable', 'numeric', 'gte:salary_min'],
            'status' => ['sometimes', 'in:active,closed'], 'job_type' => ['sometimes', 'string', 'max:50'],
            'required_skills' => ['sometimes', 'array'], 'required_skills.*' => ['string', 'max:100'],
        ]);
        $post = $this->adminService->updateJobPost(JobPost::query()->findOrFail($id), $data);

        return ApiResponse::success((new JobPostResource($post))->resolve(), 'Job post updated.');
    }

    public function categories(Request $request): JsonResponse
    {
        $filters = $request->validate(['search' => ['sometimes', 'string', 'max:150'], 'category_id' => ['sometimes', 'integer'], 'per_page' => ['sometimes', 'integer', 'min:1', 'max:100']]);
        $page = $this->adminService->categories($filters);

        return ApiResponse::success($this->paginated($page, fn ($category) => ['id' => $category->category_id, 'category_name' => $category->category_name, 'created_at' => $category->created_at]));
    }

    public function createCategory(Request $request): JsonResponse
    {
        $data = $request->validate(['category_name' => ['required', 'string', 'max:100', 'unique:categories,category_name']]);
        $category = Category::query()->create($data);

        return ApiResponse::success(['id' => $category->category_id, 'category_name' => $category->category_name], 'Category created.', 201);
    }

    public function updateCategory(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['category_name' => ['required', 'string', 'max:100', 'unique:categories,category_name,'.$id.',category_id']]);
        $category = Category::query()->findOrFail($id);
        $category->update($data);

        return ApiResponse::success(['id' => $category->category_id, 'category_name' => $category->category_name], 'Category updated.');
    }

    public function deleteCategory(int $id): JsonResponse
    {
        $category = Category::query()->findOrFail($id);
        if ($category->seekers()->exists() || $category->jobs()->exists() || JobPost::query()->where('category_id', $id)->exists()) {
            return ApiResponse::error('Category is linked to existing records and cannot be deleted.', ['category' => ['Remove or reassign linked seekers and jobs first.']], 409);
        }
        $category->delete();

        return ApiResponse::success(['id' => $id], 'Category deleted.');
    }

    public function jobs(Request $request): JsonResponse
    {
        $filters = $request->validate(['search' => ['sometimes', 'string', 'max:150'], 'category_id' => ['sometimes', 'integer', 'exists:categories,category_id'], 'per_page' => ['sometimes', 'integer', 'min:1', 'max:100']]);
        $page = $this->adminService->jobs($filters);
        $items = [];
        foreach ($page->getCollection() as $job) {
            $items[] = [
                'id' => $job->job_id,
                'title' => $job->title,
                'description' => $job->description,
                'category_id' => $job->category_id,
                'category' => $job->category?->category_name,
                'company_id' => $job->company_id,
                'company' => $job->company?->company_name,
                'location' => $job->location,
                'job_type' => $job->job_type,
                'required_skills' => json_decode($job->required_skills ?? '[]', true) ?: [],
                'created_at' => $job->created_at,
            ];
        }

        return ApiResponse::success($this->paginated($page, null, $items));
    }

    public function createJob(Request $request): JsonResponse
    {
        $data = $request->validate(['company_id' => ['required', 'integer', 'exists:companies,company_id'], 'category_id' => ['required', 'integer', 'exists:categories,category_id'], 'title' => ['required', 'string', 'max:255'], 'description' => ['required', 'string'], 'location' => ['required', 'string', 'max:100'], 'job_type' => ['required', 'string', 'max:50'], 'required_skills' => ['sometimes', 'array'], 'required_skills.*' => ['string', 'max:100']]);
        $data['required_skills'] = json_encode($data['required_skills'] ?? []);
        $job = Job::query()->create($data);

        return ApiResponse::success(['id' => $job->job_id, 'title' => $job->title, 'category_id' => $job->category_id, 'company_id' => $job->company_id], 'Job created.', 201);
    }

    public function updateJob(Request $request, int $id): JsonResponse
    {
        $data = $request->validate(['company_id' => ['sometimes', 'integer', 'exists:companies,company_id'], 'category_id' => ['sometimes', 'integer', 'exists:categories,category_id'], 'title' => ['sometimes', 'string', 'max:255'], 'description' => ['sometimes', 'string'], 'location' => ['sometimes', 'string', 'max:100'], 'job_type' => ['sometimes', 'string', 'max:50'], 'required_skills' => ['sometimes', 'array'], 'required_skills.*' => ['string', 'max:100']]);
        if (isset($data['required_skills'])) {
            $data['required_skills'] = json_encode($data['required_skills']);
        }
        $job = Job::query()->findOrFail($id);
        $job->update($data);

        return ApiResponse::success(['id' => $job->job_id, 'title' => $job->title, 'category_id' => $job->category_id, 'company_id' => $job->company_id], 'Job updated.');
    }

    public function deleteJob(int $id): JsonResponse
    {
        $job = Job::query()->findOrFail($id);
        if ($job->applications()->exists() || $job->jobPosts()->exists()) {
            return ApiResponse::error('Job is linked to existing records and cannot be deleted.', ['job' => ['Reassign or remove linked records first.']], 409);
        }
        $job->delete();

        return ApiResponse::success(['id' => $id], 'Job deleted.');
    }

    private function emailExists(string $email): bool
    {
        return Admin::query()->where('email', $email)->exists() || Seeker::query()->where('email', $email)->exists() || Company::query()->where('email', $email)->exists();
    }

    private function userSummary($user, string $role): array
    {
        $name = match ($role) {
            'seeker' => trim($user->{'first name'}.' '.$user->{'last name'}), 'company' => $user->company_name, default => $user->username
        };

        return ['id' => $user->getKey(), 'name' => $name, 'email' => $user->email, 'role' => $role, 'is_active' => (bool) $user->is_active];
    }

    private function paginated($page, ?callable $transform = null, ?array $mappedItems = null): array
    {
        return [
            'items' => $mappedItems ?? $page->getCollection()->map($transform ?? fn ($item) => $item)->values()->all(),
            'pagination' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'per_page' => $page->perPage(), 'total' => $page->total()],
        ];
    }

    public function removeJobPost(int $id): JsonResponse
    {
        $result = $this->adminService->removeJobPost($id);
        $message = $result['closed'] ? 'Job post closed to preserve application history.' : 'Job post removed.';

        return ApiResponse::success($result, $message);
    }
}
