<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CareerPath;
use App\Models\Major;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class AcademicCatalogController extends Controller
{
    public function majors(): JsonResponse
    {
        return ApiResponse::success(['items' => Major::query()->orderBy('id')->get()]);
    }

    public function careerPaths(): JsonResponse
    {
        return ApiResponse::success(['items' => CareerPath::query()->orderBy('id')->get()]);
    }

    public function courses(string $code): JsonResponse
    {
        $major = Major::query()->where('code', $code)->firstOrFail();
        $rows = $major->majorCourses()->with('course')->orderBy('id')->get();
        $items = [];

        foreach ($rows as $row) {
            $items[] = [
                'code' => $row->course->code,
                'name_ar' => $row->course->name_ar,
                'name_en' => $row->course->name_en,
                'type' => $row->type,
                'prerequisites' => $row->prerequisites ?? [],
                'min_credit_hours' => $row->min_credit_hours,
                'career_paths' => $row->career_paths ?? [],
            ];
        }

        $dataset = json_decode(file_get_contents(database_path('data/hu_it_study_plans.json')), true);
        $source = null;
        $edition = null;
        foreach ($dataset['majors'] as $entry) {
            if ($entry['code'] === $code) {
                $source = $entry['source_chart'] ?? $dataset['source'];
                $edition = $entry['study_plan_edition'] ?? null;
                break;
            }
        }

        return ApiResponse::success([
            'major' => $major,
            'source' => $source,
            'study_plan_edition' => $edition,
            'items' => $items,
        ]);
    }
}
