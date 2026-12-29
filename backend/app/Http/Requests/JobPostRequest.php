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

    protected function prepareForValidation(): void
    {
        // Multipart forms send these lists as JSON so an empty list can clear a selection.
        foreach (['technologies', 'required_academic_course_codes'] as $field) {
            $value = $this->input($field);
            if (is_string($value) && str_starts_with($value, '[')) {
                $this->merge([$field => json_decode($value, true)]);
            }
        }

        if (is_array($this->technologies) && array_is_list($this->technologies)) {
            $names = [];
            foreach ($this->technologies as $name) {
                $names[] = is_string($name) ? trim($name) : $name;
            }
            $this->merge(['technologies' => $names]);
        }
    }

    public function rules(): array
    {
        $isUpdate = $this->isMethod('PUT') || $this->isMethod('PATCH');
        $required = $isUpdate ? 'sometimes' : 'required';
        $targetRequired = ! $isUpdate && $this->user()?->provider_type ? 'required' : 'sometimes';
        $categoryRequired = $this->user()?->provider_type ? 'sometimes' : $required;
        $courseRequired = ! $isUpdate && $this->user()?->provider_type === 'course_provider' ? 'required' : 'sometimes';

        return [
            'cover_image' => [$targetRequired, 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048', 'dimensions:min_width=1,min_height=1'],
            'technologies' => [$targetRequired, 'array', 'list', 'max:20'],
            'technologies.*' => ['required', 'string', 'max:50', 'distinct:ignore_case'],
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
