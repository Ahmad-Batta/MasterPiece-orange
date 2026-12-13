<?php

namespace Database\Seeders;

use App\Models\Admin;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\JobPost;
use App\Models\Seeker;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        Admin::query()->firstOrCreate(
            ['email' => 'admin@careerhub.com'],
            ['username' => 'مدير كريرهب', 'role' => 'admin', 'password' => 'password'],
        );

        $categoryNames = [
            'الذكاء الاصطناعي', 'علم الحاسوب', 'هندسة البرمجيات',
            'أمن المعلومات والسيبراني', 'علوم البيانات وتعلم الآلة', 'نظم المعلومات الحاسوبية',
        ];
        $categories = collect($categoryNames)->mapWithKeys(fn (string $name) => [
            $name => Category::query()->firstOrCreate(['category_name' => $name]),
        ]);

        $companyData = [
            ['name' => 'شركة أفق البرمجيات', 'industry' => 'هندسة البرمجيات', 'email' => 'engineering@careerhub.com', 'location' => 'عمّان', 'description' => 'شركة أردنية تطور تطبيقات الويب والخدمات الرقمية.'],
            ['name' => 'شركة رؤى البيانات', 'industry' => 'علوم البيانات وتعلم الآلة', 'email' => 'health@careerhub.com', 'location' => 'عمّان', 'description' => 'فريق أردني يعمل على تحليل البيانات وبناء حلول الذكاء الاصطناعي.'],
            ['name' => 'شركة سند التقنية', 'industry' => 'أمن المعلومات والسيبراني', 'email' => 'digital@careerhub.com', 'location' => 'إربد', 'description' => 'شركة تقنية تقدم حلول البرمجيات وحماية المعلومات في الأردن.'],
        ];
        $companies = collect($companyData)->mapWithKeys(function (array $data): array {
            $company = Company::query()->firstOrCreate(
                ['email' => $data['email']],
                [
                    'company_name' => $data['name'],
                    'industry' => $data['industry'],
                    'description' => $data['description'],
                    'location' => $data['location'],
                    'password' => 'password',
                ],
            );

            return [$data['name'] => $company];
        });

        $seekerData = [
            ['first' => 'رنا', 'last' => 'خليل', 'email' => 'rana.khalil@careerhub.com', 'major' => 'الذكاء الاصطناعي', 'category' => 'الذكاء الاصطناعي'],
            ['first' => 'عمر', 'last' => 'ناصر', 'email' => 'omar.nasser@careerhub.com', 'major' => 'علم الحاسوب', 'category' => 'علم الحاسوب'],
            ['first' => 'لينا', 'last' => 'حداد', 'email' => 'lina.haddad@careerhub.com', 'major' => 'أمن المعلومات والسيبراني', 'category' => 'أمن المعلومات والسيبراني'],
        ];
        foreach ($seekerData as $data) {
            Seeker::query()->firstOrCreate(
                ['email' => $data['email']],
                [
                    'first name' => $data['first'],
                    'last name' => $data['last'],
                    'hashed password' => '',
                    'password' => 'password',
                    'headline' => 'خريج تخصص '.$data['major'],
                    'biography' => 'مهتم بالتعلم العملي والفرص التقنية في الأردن.',
                    'linkedIn url' => '',
                    'skills' => '[]',
                    'location' => 'عمّان',
                    'major' => $data['major'],
                    'category_id' => $categories[$data['category']]->category_id,
                ],
            );
        }

        $roleData = [
            ['title' => 'مطور تطبيقات ذكاء اصطناعي', 'category' => 'الذكاء الاصطناعي', 'company' => 'شركة رؤى البيانات', 'type' => 'Full-time', 'skills' => ['Python', 'PyTorch']],
            ['title' => 'مطور برمجيات مبتدئ', 'category' => 'علم الحاسوب', 'company' => 'شركة سند التقنية', 'type' => 'Full-time', 'skills' => ['PHP', 'SQL']],
            ['title' => 'مهندس برمجيات مبتدئ', 'category' => 'هندسة البرمجيات', 'company' => 'شركة أفق البرمجيات', 'type' => 'Full-time', 'skills' => ['Laravel', 'React']],
            ['title' => 'محلل أمن سيبراني مبتدئ', 'category' => 'أمن المعلومات والسيبراني', 'company' => 'شركة سند التقنية', 'type' => 'Full-time', 'skills' => ['Linux', 'Network Security']],
            ['title' => 'محلل بيانات مبتدئ', 'category' => 'علوم البيانات وتعلم الآلة', 'company' => 'شركة رؤى البيانات', 'type' => 'Full-time', 'skills' => ['Python', 'SQL']],
            ['title' => 'محلل نظم معلومات', 'category' => 'نظم المعلومات الحاسوبية', 'company' => 'شركة أفق البرمجيات', 'type' => 'Full-time', 'skills' => ['SQL', 'Business Analysis']],
        ];

        foreach ($roleData as $data) {
            $company = $companies[$data['company']];
            $category = $categories[$data['category']];
            $job = Job::query()->firstOrCreate(
                ['company_id' => $company->company_id, 'category_id' => $category->category_id, 'title' => $data['title']],
                [
                    'description' => 'فرصة تقنية للمبتدئين في مجال '.$data['category'].' ضمن فريق أردني.',
                    'location' => $company->location,
                    'job_type' => $data['type'],
                    'required_skills' => json_encode($data['skills'], JSON_THROW_ON_ERROR),
                ],
            );

            JobPost::query()->firstOrCreate(
                ['company_id' => $company->company_id, 'title' => $data['title']],
                [
                    'job_id' => $job->job_id,
                    'category_id' => $category->category_id,
                    'content' => 'فرصة للمشاركة في مشاريع تقنية وتطوير المهارات العملية في '.$data['category'].'.',
                    'post_type' => 'job',
                    'status' => 'active',
                    'location' => $company->location,
                ],
            );
        }

        $this->call([PlansSeeder::class, HuItStudyPlanSeeder::class, HuItOpportunitySeeder::class]);
    }
}
