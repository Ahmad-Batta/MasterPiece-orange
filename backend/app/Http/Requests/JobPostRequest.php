<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class JobPostRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $isUpdate = $this->isMethod('PUT') || $this->isMethod('PATCH');
        $required = $isUpdate ? 'sometimes' : 'required';
        $targetRequired = ! $isUpdate && $this->user()?->provider_type ? 'required' : 'sometimes';
        $categoryRequired = $this->user()?->provider_type ? 'sometimes' : $required;
        $courseRequired = ! $isUpdate && $this->user()?->provider_type === 'course_provider' ? 'required' : 'sometimes';

        return [
            'title' => [$required, 'string', 'max:255'],
            'content' => [$required, 'string'],
            'category_id' => [$categoryRequired, 'nullable', 'integer', 'exists:categories,category_id'],
            'location' => ['sometimes', 'nullable', 'string', 'max:100'],
            'job_type' => ['sometimes', 'string', 'max:50'],
            'required_skills' => ['sometimes', 'array'],
            'required_skills.*' => ['string', 'max:100'],
            'experience_level' => ['sometimes', 'nullable', 'string', 'max:50'],
            'salary_min' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'salary_max' => ['sometimes', 'nullable', 'numeric', 'gte:salary_min'],
            'status' => ['sometimes', Rule::in(['active', 'closed'])],
            'target_major_codes' => [$targetRequired, 'array', 'min:1'],
            'target_major_codes.*' => ['string', 'distinct', Rule::exists('majors', 'code')],
            'target_career_path_slugs' => [$targetRequired, 'array', 'min:1'],
            'target_career_path_slugs.*' => ['string', 'distinct', Rule::exists('career_paths', 'slug')],
            'required_academic_course_codes' => ['sometimes', 'array', 'max:100'],
            'required_academic_course_codes.*' => ['string', 'distinct', Rule::exists('courses', 'code')],
            'internship_details' => ['sometimes', 'nullable', 'string'],
            'internship_duration_weeks' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'is_university_requirement' => ['sometimes', 'boolean'],
            'course_details' => ['sometimes', 'nullable', 'string'],
            'course_fee_amount' => [$courseRequired, 'numeric', 'min:0'],
            'course_fee_currency' => [$courseRequired, 'string', 'regex:/^[A-Z]{3}$/'],
        ];
    }
}
