<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Company;
use App\Models\JobPost;
use Illuminate\Database\Seeder;

class HuItOpportunitySeeder extends Seeder
{
    public function run(): void
    {
        $internshipProvider = Company::query()->firstOrCreate(
            ['company_name' => 'مركز كريرهب للتدريب التقني التجريبي'],
            [
                'industry' => 'تدريب تقني',
                'description' => 'مزود تدريب تجريبي يعرض فرصاً تعليمية توضيحية، وليست شواغر تدريب متاحة فعلياً.',
                'location' => 'عمّان',
                'provider_type' => 'internship_provider',
                'verification_status' => 'verified',
                'is_active' => true,
            ],
        );

        $courseProvider = Company::query()->firstOrCreate(
            ['company_name' => 'أكاديمية كريرهب للدورات التجريبية'],
            [
                'industry' => 'دورات تقنية',
                'description' => 'مزود دورات تجريبي يعرض محتوى تعليمياً توضيحياً، والتسجيل الفعلي غير متاح.',
                'location' => 'عبر الإنترنت',
                'provider_type' => 'course_provider',
                'verification_status' => 'verified',
                'is_active' => true,
            ],
        );

        $opportunities = [
            ['تطوير تطبيقات الذكاء الاصطناعي', 'الذكاء الاصطناعي', 'ai_data', ['DS_AI', 'CS'], 10, 45, true],
            ['أساسيات علم الحاسوب وتطوير الويب', 'علم الحاسوب', 'fullstack', ['CS', 'CIS'], 8, 25, false],
            ['هندسة البرمجيات واختبار الجودة', 'هندسة البرمجيات', 'se_qa', ['SE', 'CS'], 6, 15, true],
            ['أساسيات أمن المعلومات والسيبراني', 'أمن المعلومات والسيبراني', 'cybersecurity', ['CYBER', 'CS'], 8, 20, false],
            ['تحليل البيانات وتعلم الآلة', 'علوم البيانات وتعلم الآلة', 'ai_data', ['DS_AI', 'BIT'], 10, 45, false],
            ['تصميم نظم المعلومات الحاسوبية', 'نظم المعلومات الحاسوبية', 'ui_ux_product', ['CIS', 'BIT'], 6, 0, false],
        ];

        foreach ($opportunities as [$subject, $specialization, $path, $majors, $weeks, $fee, $universityRequirement]) {
            $category = Category::query()->firstOrCreate(['category_name' => $specialization]);
            $internship = JobPost::query()->firstOrCreate(
                ['company_id' => $internshipProvider->company_id, 'title' => 'تدريب تجريبي: '.$subject],
                [
                    'content' => 'فرصة تدريب توضيحية في '.$subject.' لطلبة التقنية في الأردن. هذه عينة وليست فرصة مفتوحة للتقديم.',
                    'post_type' => 'internship',
                    'status' => 'active',
                    'category_id' => $category->category_id,
                    'location' => 'عمّان / هجين',
                    'target_major_codes' => $majors,
                    'target_career_path_slugs' => [$path],
                    'internship_details' => 'مشروع طلابي بإشراف أسبوعي وعرض نهائي للأعمال. هذه بيانات تجريبية ولا يتوفر مقعد تدريب فعلي.',
                    'internship_duration_weeks' => $weeks,
                    'is_university_requirement' => $universityRequirement,
                ],
            );
            if ($internship->is_university_requirement !== $universityRequirement) {
                $internship->is_university_requirement = $universityRequirement;
                $internship->save();
            }

            JobPost::query()->firstOrCreate(
                ['company_id' => $courseProvider->company_id, 'title' => 'دورة تجريبية: '.$subject],
                [
                    'content' => 'دورة تقنية توضيحية في '.$subject.' لطلبة التقنية في الأردن. التسجيل الفعلي غير متاح.',
                    'post_type' => 'course',
                    'status' => 'active',
                    'category_id' => $category->category_id,
                    'location' => 'عبر الإنترنت',
                    'target_major_codes' => $majors,
                    'target_career_path_slugs' => [$path],
                    'course_details' => 'دروس للمبتدئين وتمارين عملية ومشروع نهائي صغير. هذه بيانات تجريبية والتسجيل غير متاح.',
                    'course_fee_amount' => $fee,
                    'course_fee_currency' => 'JOD',
                    'is_university_requirement' => false,
                ],
            );
        }
    }
}
