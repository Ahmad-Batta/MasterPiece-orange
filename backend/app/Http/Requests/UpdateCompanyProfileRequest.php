<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateCompanyProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $company = $this->user();

        return [
            'company_name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => [
                'sometimes', 'required', 'email', 'max:255',
                Rule::unique('admin', 'email'),
                Rule::unique('seeker', 'email'),
                Rule::unique('companies', 'email')->ignore($company?->company_id, 'company_id'),
            ],
            'industry' => ['sometimes', 'required', 'string', 'max:100'],
            'provider_type' => ['sometimes', 'required', Rule::in(['internship_provider', 'course_provider'])],
            'courses_commission_agreed' => ['sometimes', 'accepted'],
            'about' => ['sometimes', 'nullable', 'string'],
            'culture' => ['sometimes', 'nullable', 'string'],
            'location' => ['sometimes', 'required', 'string', 'max:100'],
            'website' => ['sometimes', 'nullable', 'url', 'max:255'],
            'logo_url' => ['sometimes', 'nullable', 'url', 'max:255'],
            'master_profile' => ['sometimes', 'array:username,phone_country_code,phone_number,headquarters_city,headquarters_country,linkedin_url,founded_date,founded_year,company_size,business_model,workflow,work_mode,tools,benefits'],
            'master_profile.username' => ['sometimes', 'nullable', 'string', 'max:100'],
            'master_profile.phone_country_code' => ['sometimes', 'nullable', 'regex:/^\+[1-9][0-9]{0,3}$/'],
            'master_profile.phone_number' => ['sometimes', 'nullable', 'regex:/^\d{10}$/'],
            'master_profile.headquarters_city' => ['sometimes', 'nullable', 'string', 'max:80'],
            'master_profile.headquarters_country' => ['sometimes', 'nullable', 'string', 'max:80'],
            'master_profile.linkedin_url' => ['sometimes', 'nullable', 'url:http,https', 'max:255'],
            'master_profile.founded_date' => ['sometimes', 'nullable', 'date_format:Y-m-d', 'after_or_equal:1800-01-01', 'before_or_equal:today'],
            'master_profile.founded_year' => ['sometimes', 'nullable', 'integer', 'between:1800,'.date('Y')],
            'master_profile.company_size' => ['sometimes', 'nullable', Rule::in(['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'])],
            'master_profile.business_model' => ['sometimes', 'nullable', Rule::in(['b2b', 'b2c', 'b2g', 'nonprofit', 'mixed', 'other'])],
            'master_profile.workflow' => ['sometimes', 'nullable', Rule::in(['project', 'agile', 'waterfall', 'lean', 'research', 'clinical', 'other'])],
            'master_profile.work_mode' => ['sometimes', 'nullable', Rule::in(['onsite', 'hybrid', 'remote', 'flexible'])],
            'master_profile.tools' => ['sometimes', 'array', 'max:30'],
            'master_profile.tools.*' => ['string', 'max:80'],
            'master_profile.benefits' => ['sometimes', 'array', 'max:30'],
            'master_profile.benefits.*' => ['string', 'max:80'],
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator): void {
            $company = $this->user();
            $newType = $this->input('provider_type');
            if ($newType && $company->provider_type && $newType !== $company->provider_type
                && $company->jobPosts()->where('status', 'active')->whereIn('post_type', ['internship', 'course'])->exists()) {
                $validator->errors()->add('provider_type', 'Close active opportunities before changing provider type.');
            }
            if ($this->has('courses_commission_agreed')) {
                $type = $newType ?: $company->provider_type;
                if ($type !== 'course_provider') {
                    $validator->errors()->add('courses_commission_agreed', 'Only course providers can accept the course commission.');
                }
            }
        }];
    }
}
