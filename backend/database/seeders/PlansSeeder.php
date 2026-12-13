<?php

namespace Database\Seeders;

use App\Models\Plan;
use Illuminate\Database\Seeder;

class PlansSeeder extends Seeder
{
    public function run(): void
    {
        Plan::query()->firstOrCreate(
            ['slug' => 'seeker-pro'],
            [
                'name' => 'باقة الباحث الاحترافية القديمة', 'target_role' => 'seeker', 'price' => 9.99, 'currency' => 'USD',
                'duration_days' => 30, 'features' => ['تحليلات مطابقة غير محدودة', 'تفاصيل المطابقة', 'أسئلة للمقابلة'], 'is_active' => false,
            ],
        );
        Plan::query()->where('slug', 'seeker-pro')->update(['is_active' => false]);

        Plan::query()->firstOrCreate(
            ['slug' => 'company-pro'],
            [
                'name' => 'باقة الشركات الاحترافية', 'target_role' => 'company', 'price' => 29.99, 'currency' => 'USD',
                'duration_days' => 30, 'features' => ['تحليلات غير محدودة للمتقدمين', 'تقارير تفصيلية للمطابقة', 'أسئلة للمقابلة'], 'is_active' => true,
            ],
        );

        Plan::query()->firstOrCreate(
            ['slug' => 'student-interview-30-day'],
            [
                'name' => 'التحضير للمقابلات للطلاب (30 يوماً)', 'target_role' => 'seeker',
                'price' => 5, 'currency' => 'JOD', 'duration_days' => 30,
                'features' => ['تدريب غير محدود على المقابلات لمدة 30 يوماً', 'تجديد يدوي'],
                'is_active' => true,
            ],
        );
    }
}
