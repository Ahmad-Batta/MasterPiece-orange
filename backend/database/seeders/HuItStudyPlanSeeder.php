<?php

namespace Database\Seeders;

use App\Models\CareerPath;
use App\Models\Course;
use App\Models\Major;
use App\Models\MajorCourse;
use Illuminate\Database\Seeder;

class HuItStudyPlanSeeder extends Seeder
{
    public function run(): void
    {
        $path = database_path('data/hu_it_study_plans.json');
        $data = json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);

        foreach ($data['career_paths'] as $pathData) {
            CareerPath::updateOrCreate(
                ['slug' => $pathData['slug']],
                ['name_ar' => $pathData['name_ar'], 'name_en' => $pathData['name_en']],
            );
        }

        foreach ($data['majors'] as $majorData) {
            $major = Major::updateOrCreate(
                ['code' => $majorData['code']],
                ['name_ar' => $majorData['name_ar'], 'name_en' => $majorData['name_en']],
            );

            foreach ($majorData['courses'] as $courseData) {
                $course = Course::updateOrCreate(
                    ['code' => $courseData['code']],
                    ['name_ar' => $courseData['name_ar'], 'name_en' => $courseData['name_en']],
                );

                MajorCourse::updateOrCreate(
                    ['major_id' => $major->id, 'course_id' => $course->id],
                    [
                        'type' => $courseData['type'],
                        'prerequisites' => $courseData['prerequisites'],
                        'min_credit_hours' => $courseData['min_credit_hours'],
                        'career_paths' => $courseData['career_paths'] ?? [],
                    ],
                );
            }
        }
    }
}
