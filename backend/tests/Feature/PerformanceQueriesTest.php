<?php

namespace Tests\Feature;

use App\Http\Resources\JobPostResource;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\JobPost;
use App\Services\CompanyService;
use App\Services\OpportunityService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PerformanceQueriesTest extends TestCase
{
    use RefreshDatabase;

    public function test_company_stats_use_five_queries_without_applications(): void
    {
        $company = $this->company();

        DB::enableQueryLog();
        DB::flushQueryLog();
        $stats = app(CompanyService::class)->stats($company);
        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $this->assertCount(5, $queries);
        $this->assertSame(0, $stats['total_applicants']);
        $this->assertSame('0.000', $stats['course_revenue']['gross_amount']);
    }

    public function test_public_opportunities_load_relations_in_bounded_queries(): void
    {
        $company = $this->company();
        $category = Category::query()->create(['category_name' => 'Technology']);

        foreach (range(1, 10) as $number) {
            $job = Job::query()->create([
                'company_id' => $company->company_id,
                'category_id' => $category->category_id,
                'title' => 'Role '.$number,
                'description' => 'Training',
                'location' => 'Amman',
                'job_type' => 'Training',
                'required_skills' => '[]',
            ]);
            JobPost::query()->create([
                'company_id' => $company->company_id,
                'job_id' => $job->job_id,
                'title' => 'Role '.$number,
                'content' => 'Training',
                'post_type' => 'internship',
                'status' => 'active',
            ]);
        }

        DB::enableQueryLog();
        DB::flushQueryLog();
        $posts = app(OpportunityService::class)->matching('internship_provider', null, null)->get();
        $items = $posts->map(fn (JobPost $post) => (new JobPostResource($post))->resolve());
        $queries = DB::getQueryLog();
        DB::disableQueryLog();

        $this->assertCount(10, $items);
        $this->assertLessThanOrEqual(5, count($queries));
        $this->assertSame('Technology', $items[0]['category']);
    }

    private function company(): Company
    {
        return Company::query()->create([
            'company_name' => 'Training Provider',
            'industry' => 'Technology',
            'description' => 'Practical training',
            'location' => 'Amman',
            'email' => 'provider@example.test',
            'password' => 'secret-password',
            'provider_type' => 'internship_provider',
            'verification_status' => 'verified',
        ]);
    }
}
