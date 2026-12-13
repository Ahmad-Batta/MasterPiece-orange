<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Company;
use App\Models\JobPost;
use App\Models\Seeker;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ArabicSeedersTest extends TestCase
{
    use RefreshDatabase;

    public function test_default_seeders_create_arabic_specializations_and_both_provider_types_once(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->seed(DatabaseSeeder::class);

        $specializations = [
            'الذكاء الاصطناعي',
            'علم الحاسوب',
            'هندسة البرمجيات',
            'أمن المعلومات والسيبراني',
            'علوم البيانات وتعلم الآلة',
            'نظم المعلومات الحاسوبية',
        ];

        $this->assertEqualsCanonicalizing($specializations, Category::query()->pluck('category_name')->all());
        $this->assertSame(3, Seeker::query()->count());
        $this->assertSame(6, JobPost::query()->where('post_type', 'job')->count());
        $this->assertSame(6, JobPost::query()->where('post_type', 'internship')->count());
        $this->assertSame(6, JobPost::query()->where('post_type', 'course')->count());

        $trainingProvider = Company::query()->where('provider_type', 'internship_provider')->firstOrFail();
        $courseProvider = Company::query()->where('provider_type', 'course_provider')->firstOrFail();
        $this->assertSame('verified', $trainingProvider->verification_status);
        $this->assertSame('verified', $courseProvider->verification_status);

        foreach (JobPost::query()->with('category', 'company')->get() as $post) {
            $this->assertContains($post->category?->category_name, $specializations);
            $this->assertNotNull($post->company);
            $this->assertSame('active', $post->status);

            if ($post->post_type === 'internship') {
                $this->assertSame($trainingProvider->company_id, $post->company_id);
            }
            if ($post->post_type === 'course') {
                $this->assertSame($courseProvider->company_id, $post->company_id);
            }
        }
    }
}
