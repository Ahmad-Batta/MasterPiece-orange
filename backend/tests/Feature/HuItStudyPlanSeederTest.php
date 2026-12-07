<?php

namespace Tests\Feature;

use App\Models\CareerPath;
use App\Models\Course;
use App\Models\Major;
use App\Models\MajorCourse;
use Database\Seeders\HuItStudyPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HuItStudyPlanSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_study_plans_seed_all_six_majors_and_can_run_twice(): void
    {
        $this->seed(HuItStudyPlanSeeder::class);
        $this->assertSame(6, Major::count());
        $this->assertSame(6, CareerPath::count());
        $this->assertSame(129, Course::count());
        $this->assertSame(257, MajorCourse::count());

        foreach (['DS_AI' => 10, 'BIT' => 12, 'CIS' => 12, 'CS' => 12, 'CYBER' => 11, 'SE' => 8] as $code => $electives) {
            $major = Major::where('code', $code)->firstOrFail();
            $this->assertSame($electives, $major->majorCourses()->where('type', 'major_elective')->count());
        }

        $this->assertSame(90, MajorCourse::where('min_credit_hours', 90)->firstOrFail()->min_credit_hours);
        $this->seed(HuItStudyPlanSeeder::class);
        $this->assertSame(129, Course::count());
        $this->assertSame(257, MajorCourse::count());
    }
}
