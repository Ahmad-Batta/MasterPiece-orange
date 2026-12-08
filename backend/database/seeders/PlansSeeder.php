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
                'name' => 'Seeker Pro', 'target_role' => 'seeker', 'price' => 9.99, 'currency' => 'USD',
                'duration_days' => 30, 'features' => ['Unlimited AI job matches', 'Detailed match insights', 'Interview question generation'], 'is_active' => false,
            ],
        );
        Plan::query()->where('slug', 'seeker-pro')->update(['is_active' => false]);

        Plan::query()->firstOrCreate(
            ['slug' => 'company-pro'],
            [
                'name' => 'Company Pro', 'target_role' => 'company', 'price' => 29.99, 'currency' => 'USD',
                'duration_days' => 30, 'features' => ['Unlimited AI applicant insights', 'Detailed candidate match reports', 'Interview question generation'], 'is_active' => true,
            ],
        );

        Plan::query()->firstOrCreate(
            ['slug' => 'student-interview-30-day'],
            [
                'name' => 'Student Interview Prep (30 days)', 'target_role' => 'seeker',
                'price' => 5, 'currency' => 'USD', 'duration_days' => 30,
                'features' => ['Unlimited interview practice for 30 days', 'Manual renewal'],
                'is_active' => true,
            ],
        );
    }
}
