<?php

namespace App\Services;

use App\Models\Seeker;

class ElectiveRecommendationService
{
    public function recommend(Seeker $student): array
    {
        $completed = $student->completed_course_codes ?? [];
        $path = $student->targetCareerPath;
        $rows = $student->academicMajor->majorCourses()->with('course')->orderBy('id')->get();
        $groups = [
            'eligible_now' => [],
            'locked_prerequisite' => [],
            'already_completed' => [],
        ];

        foreach ($rows as $row) {
            if ($row->type !== 'major_elective') {
                continue;
            }
            if (! in_array($path->slug, $row->career_paths ?? [], true)) {
                continue;
            }

            $missingCodes = [];
            foreach ($row->prerequisites ?? [] as $code) {
                if (! in_array($code, $completed, true)) {
                    $missingCodes[] = $code;
                }
            }

            $missingHours = null;
            if ($row->min_credit_hours !== null && $student->completed_credit_hours < $row->min_credit_hours) {
                $missingHours = $row->min_credit_hours;
            }

            $status = 'eligible_now';
            if ($missingCodes || $missingHours !== null) {
                $status = 'locked_prerequisite';
            }
            if (in_array($row->course->code, $completed, true)) {
                $status = 'already_completed';
            }

            $groups[$status][] = [
                'code' => $row->course->code,
                'name_ar' => $row->course->name_ar,
                'name_en' => $row->course->name_en,
                'status' => $status,
                'prerequisites' => $row->prerequisites ?? [],
                'min_credit_hours' => $row->min_credit_hours,
                'missing_prerequisite_codes' => $status === 'locked_prerequisite' ? $missingCodes : [],
                'missing_credit_hours' => $status === 'locked_prerequisite' ? $missingHours : null,
            ];
        }

        return $groups;
    }
}
