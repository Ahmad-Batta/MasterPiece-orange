<?php

namespace App\Http\Requests;

use App\Models\Major;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class AcademicProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'major_id' => ['required', 'integer', Rule::exists('majors', 'id')],
            'completed_credit_hours' => ['required', 'integer', 'min:0'],
            'completed_course_codes' => ['present', 'array'],
            'completed_course_codes.*' => ['required', 'string', 'distinct'],
            'target_career_path_id' => ['required', 'integer', Rule::exists('career_paths', 'id')],
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator): void {
            $major = Major::query()->find($this->input('major_id'));
            if (! $major || ! is_array($this->input('completed_course_codes'))) {
                return;
            }

            $knownCodes = $major->majorCourses()->with('course')->get()
                ->pluck('course.code')->all();
            foreach ($this->input('completed_course_codes') as $index => $code) {
                if (is_string($code) && ! in_array($code, $knownCodes, true)) {
                    $validator->errors()->add('completed_course_codes.'.$index, 'Course must belong to the selected major.');
                }
            }
        }];
    }
}
