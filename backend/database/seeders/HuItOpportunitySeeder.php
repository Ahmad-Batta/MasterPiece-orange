<?php

namespace Database\Seeders;

use App\Models\Company;
use App\Models\JobPost;
use Illuminate\Database\Seeder;

class HuItOpportunitySeeder extends Seeder
{
    public function run(): void
    {
        $internshipProvider = Company::query()->firstOrCreate(
            ['company_name' => 'CareerHub Demo IT Training'],
            [
                'industry' => 'Information Technology',
                'description' => 'Demo provider for sample HU IT internships. These are examples, not open placements.',
                'location' => 'Amman',
                'provider_type' => 'internship_provider',
                'verification_status' => 'verified',
                'is_active' => true,
            ],
        );

        $courseProvider = Company::query()->firstOrCreate(
            ['company_name' => 'CareerHub Demo Learning'],
            [
                'industry' => 'Information Technology Education',
                'description' => 'Demo provider for sample HU IT courses. These are examples, not real enrolments.',
                'location' => 'Online',
                'provider_type' => 'course_provider',
                'verification_status' => 'verified',
                'is_active' => true,
            ],
        );

        $opportunities = [
            ['Full-Stack Web Development', 'fullstack', ['CS', 'SE', 'CIS', 'BIT'], 8, 25, true],
            ['Mobile App Development', 'mobile', ['CS', 'SE', 'CIS'], 8, 30, false],
            ['Applied AI and Data Analysis', 'ai_data', ['DS_AI', 'CS', 'BIT'], 10, 45, true],
            ['Cybersecurity Fundamentals', 'cybersecurity', ['CYBER', 'CS', 'CIS'], 8, 20, false],
            ['Software Testing and QA', 'se_qa', ['SE', 'CS', 'BIT'], 6, 15, true],
            ['UI/UX and Product Design', 'ui_ux_product', ['BIT', 'CIS', 'SE'], 6, 0, false],
        ];

        foreach ($opportunities as [$subject, $path, $majors, $weeks, $fee, $universityRequirement]) {
            $internship = JobPost::query()->firstOrCreate(
                ['company_id' => $internshipProvider->company_id, 'title' => 'Demo Internship: '.$subject],
                [
                    'content' => 'Sample HU IT training opportunity for '.$subject.'. This is a demo listing, not an open internship.',
                    'post_type' => 'internship',
                    'status' => 'active',
                    'location' => 'Amman / Hybrid',
                    'target_major_codes' => $majors,
                    'target_career_path_slugs' => [$path],
                    'internship_details' => 'Example supervised student project with weekly mentoring and a final portfolio presentation. Demo only; no real placement is offered.',
                    'internship_duration_weeks' => $weeks,
                    'is_university_requirement' => $universityRequirement,
                ],
            );
            if ($internship->is_university_requirement !== $universityRequirement) {
                $internship->is_university_requirement = $universityRequirement;
                $internship->save();
            }

            JobPost::query()->firstOrCreate(
                ['company_id' => $courseProvider->company_id, 'title' => 'Demo Course: '.$subject],
                [
                    'content' => 'Sample low-cost HU IT course for '.$subject.'. This is a demo listing, not a real course enrolment.',
                    'post_type' => 'course',
                    'status' => 'active',
                    'location' => 'Online',
                    'target_major_codes' => $majors,
                    'target_career_path_slugs' => [$path],
                    'course_details' => 'Example beginner-friendly lessons, practical exercises, and a small final project. Demo only; enrolment is not available.',
                    'course_fee_amount' => $fee,
                    'course_fee_currency' => 'JOD',
                    'is_university_requirement' => false,
                ],
            );
        }
    }
}
