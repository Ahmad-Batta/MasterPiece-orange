<?php

namespace App\Http\Requests;

use App\Support\CvCredentials;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class GenerateCvRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'full_name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'bio' => ['sometimes', 'nullable', 'string', 'max:10000'],
            'phone' => ['sometimes', 'nullable', 'string', 'regex:/^\d{10}$/'],
            'city' => ['sometimes', 'nullable', 'string', 'max:100'],
            'linkedin_url' => ['sometimes', 'nullable', 'string', 'max:255'],
            'github_url' => ['sometimes', 'nullable', 'string', 'max:255'],
            'education' => ['sometimes', 'array', 'max:20'],
            'education.*.degree' => ['sometimes', 'nullable', 'string', 'max:255'],
            'education.*.institution' => ['sometimes', 'nullable', 'string', 'max:255'],
            'education.*.location' => ['sometimes', 'nullable', 'string', 'max:150'],
            'education.*.start_date' => ['sometimes', 'nullable', 'string', 'max:50'],
            'education.*.end_date' => ['sometimes', 'nullable', 'string', 'max:50'],
            'education.*.details' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'skills_grouped' => ['sometimes', 'array', 'max:30'],
            'skills_grouped.*.category' => ['required', 'string', 'max:100'],
            'skills_grouped.*.items' => ['required', 'array', 'max:50'],
            'skills_grouped.*.items.*' => ['required', 'string', 'max:100'],
            'experience' => ['sometimes', 'array', 'max:30'],
            'experience.*.title' => ['required', 'string', 'max:255'],
            'experience.*.organization' => ['sometimes', 'nullable', 'string', 'max:255'],
            'experience.*.location' => ['sometimes', 'nullable', 'string', 'max:150'],
            'experience.*.start_date' => ['sometimes', 'nullable', 'string', 'max:50'],
            'experience.*.end_date' => ['sometimes', 'nullable', 'string', 'max:50'],
            'experience.*.bullets' => ['sometimes', 'array', 'max:20'],
            'experience.*.bullets.*' => ['string', 'max:1000'],
            'projects' => ['sometimes', 'array', 'max:30'],
            'projects.*.title' => ['required', 'string', 'max:255'],
            'projects.*.organization' => ['sometimes', 'nullable', 'string', 'max:255'],
            'projects.*.date_range' => ['sometimes', 'nullable', 'string', 'max:100'],
            'projects.*.bullets' => ['sometimes', 'array', 'max:20'],
            'projects.*.bullets.*' => ['string', 'max:1000'],
        ] + CvCredentials::rules();
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            foreach (['experience', 'education'] as $section) {
                $rows = $this->input($section, []);
                if (! is_array($rows)) {
                    continue;
                }
                foreach ($rows as $index => $row) {
                    if (! is_array($row)) {
                        continue;
                    }
                    $start = strtotime((string) ($row['start_date'] ?? ''));
                    $end = strtotime((string) ($row['end_date'] ?? ''));
                    if ($start !== false && $end !== false && $end < $start) {
                        $validator->errors()->add("$section.$index.end_date", 'End date must be on or after start date.');
                    }
                }
            }
        });
    }
}
