<?php

namespace Database\Seeders;

use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\JobPost;
use App\Models\MatchingJob;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Seeker;
use App\Services\SeekerCvService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(PlansSeeder::class);

        DB::transaction(function (): void {
            $categories = [];
            foreach (['Engineering', 'Information Technology', 'Business', 'Medicine', 'Arts and Design'] as $name) {
                $categories[$name] = Category::query()->firstOrCreate(['category_name' => $name]);
            }

            $companies = [];
            foreach ([
                ['name' => 'Demo Cedar Technology', 'email' => 'company.tech.demo@careerhub.test', 'industry' => 'Information Technology', 'verification' => 'verified', 'city' => 'Amman'],
                ['name' => 'Demo Horizon Engineering', 'email' => 'company.engineering.demo@careerhub.test', 'industry' => 'Engineering', 'verification' => 'verified', 'city' => 'Irbid'],
                ['name' => 'Demo Olive Medical', 'email' => 'company.medical.demo@careerhub.test', 'industry' => 'Medicine', 'verification' => 'pending', 'city' => 'Amman'],
                ['name' => 'Demo Atlas Creative', 'email' => 'company.unverified.demo@careerhub.test', 'industry' => 'Arts and Design', 'verification' => 'unverified', 'city' => 'Aqaba'],
            ] as $details) {
                $company = Company::query()->firstOrCreate(['email' => $details['email']], [
                    'company_name' => $details['name'],
                    'industry' => $details['industry'],
                    'description' => $details['name'].' recruits early career specialists and supports practical learning.',
                    'culture' => 'Mentorship, collaboration, and transparent hiring.',
                    'location' => $details['city'],
                    'website' => 'https://example.org',
                    'password' => 'DemoPass123!',
                    'verification_status' => $details['verification'],
                    'profile_score' => 85,
                    'free_ai_uses_remaining' => 2,
                ]);
                $companies[$details['industry']] = $company;
            }

            $seekers = [];
            foreach ([
                ['first' => 'Maya', 'last' => 'Saleh', 'email' => 'seeker.tech.demo@careerhub.test', 'major' => 'Computer Science', 'category' => 'Information Technology', 'skills' => ['PHP', 'React', 'SQL']],
                ['first' => 'Kareem', 'last' => 'Haddad', 'email' => 'seeker.engineering.demo@careerhub.test', 'major' => 'Civil Engineering', 'category' => 'Engineering', 'skills' => ['AutoCAD', 'Structural Analysis']],
                ['first' => 'Lina', 'last' => 'Nasser', 'email' => 'seeker.business.demo@careerhub.test', 'major' => 'Finance', 'category' => 'Business', 'skills' => ['Financial Analysis', 'Excel']],
                ['first' => 'Omar', 'last' => 'Khalil', 'email' => 'seeker.health.demo@careerhub.test', 'major' => 'Medicine', 'category' => 'Medicine', 'skills' => ['Research', 'Documentation']],
                ['first' => 'Rana', 'last' => 'Mansour', 'email' => 'seeker.design.demo@careerhub.test', 'major' => 'Graphic Design', 'category' => 'Arts and Design', 'skills' => ['Figma', 'Illustration']],
            ] as $details) {
                $seeker = Seeker::query()->firstOrCreate(['email' => $details['email']], [
                    'first name' => $details['first'],
                    'last name' => $details['last'],
                    'hashed password' => '',
                    'password' => 'DemoPass123!',
                    'headline' => $details['major'].' graduate',
                    'biography' => 'Early career '.$details['major'].' specialist with practical projects and a strong interest in collaborative work.',
                    'resume url' => '',
                    'linkedIn url' => '',
                    'skills' => json_encode($details['skills'], JSON_THROW_ON_ERROR),
                    'location' => 'Amman',
                    'city' => 'Amman',
                    'phone' => '+962790000000',
                    'major' => $details['major'],
                    'category_id' => $categories[$details['category']]->category_id,
                    'linkedin_url' => 'https://linkedin.com',
                    'education' => [['institution' => 'University of Jordan', 'degree' => 'Bachelor', 'field' => $details['major'], 'year' => '2025']],
                    'experience' => [['title' => 'Graduate Intern', 'company' => 'University Project Lab', 'description' => ['Delivered a collaborative academic project.']]],
                    'projects' => [['title' => 'Graduate Capstone', 'description' => 'Built and presented a practical project.']],
                    'skills_grouped' => [['category' => 'Technical', 'items' => $details['skills']]],
                    'certifications' => [['title' => 'Career Readiness', 'issuer' => 'University of Jordan', 'year' => '2025']],
                    'languages' => [['language' => 'Arabic', 'proficiency' => 'Native'], ['language' => 'English', 'proficiency' => 'Professional']],
                    'profile_strength' => 80,
                    'free_ai_uses_remaining' => 2,
                ]);
                $seekers[] = $seeker;
            }

            $posts = [];
            foreach ([
                ['Software Developer', 'Information Technology', 'Information Technology', 'active', ['PHP', 'React', 'SQL']],
                ['Frontend Developer', 'Information Technology', 'Information Technology', 'active', ['React', 'JavaScript']],
                ['Graduate Civil Engineer', 'Engineering', 'Engineering', 'active', ['AutoCAD', 'Structural Analysis']],
                ['Project Coordinator', 'Engineering', 'Business', 'active', ['Planning', 'Excel']],
                ['Clinical Research Assistant', 'Medicine', 'Medicine', 'closed', ['Research', 'Documentation']],
                ['Visual Designer', 'Arts and Design', 'Arts and Design', 'closed', ['Figma', 'Illustration']],
            ] as [$title, $industry, $category, $status, $skills]) {
                $company = $companies[$industry];
                $job = Job::query()->firstOrCreate(
                    ['company_id' => $company->company_id, 'category_id' => $categories[$category]->category_id, 'title' => $title],
                    ['description' => 'Collaborate on real projects and develop practical skills.', 'location' => $company->location, 'job_type' => 'Full-time', 'required_skills' => json_encode($skills, JSON_THROW_ON_ERROR)],
                );
                $posts[] = JobPost::query()->firstOrCreate(
                    ['company_id' => $company->company_id, 'title' => $title],
                    ['job_id' => $job->job_id, 'category_id' => $categories[$category]->category_id, 'content' => 'Join our team to work on practical projects. Required skills: '.implode(', ', $skills).'.', 'post_type' => 'job', 'status' => $status, 'location' => $company->location, 'salary_min' => 700, 'salary_max' => 1200, 'experience_level' => 'Entry level'],
                );
            }

            $statuses = ['Applied', 'Shortlisted', 'Interview Scheduled', 'Offered', 'Rejected', 'Applied', 'Shortlisted', 'Interview Scheduled', 'Offered', 'Rejected'];
            $scores = [18, 34, 52, 68, 84, 92, 77, 61, 43, 27];
            foreach ($statuses as $index => $status) {
                $seeker = $seekers[$index % count($seekers)];
                $post = $posts[$index % 4];
                $score = $scores[$index];
                $strengths = ['Relevant academic background', 'Practical project experience'];
                $weaknesses = ['Could strengthen industry-specific experience'];
                $questions = ['Tell us about a project related to this role.', 'How would you approach a new challenge?'];
                Application::query()->firstOrCreate(
                    ['seeker_id' => $seeker->seeker_id, 'job_post_id' => $post->post_id],
                    ['job_id' => $post->job_id, 'status' => $status, 'applied_at' => now()->subDays(10 - $index), 'match_percentage' => $score, 'strengths' => $strengths, 'weaknesses' => $weaknesses, 'interview_questions' => $questions, 'interview_date' => $status === 'Interview Scheduled' ? now()->addDays(7) : null, 'interview_link' => $status === 'Interview Scheduled' ? 'https://meet.example.org/interview' : null],
                );
                MatchingJob::query()->firstOrCreate(
                    ['seeker_id' => $seeker->seeker_id, 'job_post_id' => $post->post_id],
                    ['job_id' => $post->job_id, 'match_score' => $score, 'match_percentage' => $score, 'strengths' => $strengths, 'weaknesses' => $weaknesses, 'interview_questions' => $questions],
                );
            }

            $seekerPlan = Plan::query()->where('slug', 'seeker-pro')->firstOrFail();
            $companyPlan = Plan::query()->where('slug', 'company-pro')->firstOrFail();
            foreach ([
                [$seekers[0], $seekerPlan, 'demo', 'demo-careerhub-seeker-usd', 'USD', 'paid'],
                [$companies['Information Technology'], $companyPlan, 'demo', 'demo-careerhub-company-jod', 'JOD', 'paid'],
                [$seekers[1], $seekerPlan, 'stripe', 'cs_test_careerhub_seeker_usd', 'USD', 'paid'],
                [$companies['Engineering'], $companyPlan, 'stripe', 'cs_test_careerhub_company_failed', 'USD', 'failed'],
            ] as [$owner, $plan, $gateway, $session, $currency, $status]) {
                Payment::query()->firstOrCreate(['gateway_session_id' => $session], [
                    'payable_type' => $owner::class, 'payable_id' => $owner->getKey(), 'plan_id' => $plan->id,
                    'amount' => $currency === 'JOD' ? '21.00' : $plan->price, 'currency' => $currency,
                    'gateway' => $gateway, 'status' => $status, 'paid_at' => $status === 'paid' ? now()->subDays(2) : null,
                ]);
            }

            foreach ([$seekers[0], $companies['Information Technology']] as $subscriber) {
                if ($subscriber->plan === 'free') {
                    $subscriber->plan = 'pro';
                    $subscriber->plan_expires_at = now()->addDays(30);
                    $subscriber->save();
                }
            }

            foreach ([$seekers[0], $seekers[1], $companies['Information Technology']] as $owner) {
                $owner->notifications()->firstOrCreate(
                    ['type' => 'demo_application_update', 'title' => 'Application activity'],
                    ['message' => 'A new hiring update is ready to review.', 'data' => ['demo' => true]],
                );
            }
        });

        foreach (Seeker::query()->whereIn('email', [
            'seeker.tech.demo@careerhub.test', 'seeker.engineering.demo@careerhub.test',
            'seeker.business.demo@careerhub.test', 'seeker.health.demo@careerhub.test',
            'seeker.design.demo@careerhub.test',
        ])->get() as $seeker) {
            if (! $seeker->cv_path || ! Storage::disk('local')->exists($seeker->cv_path)) {
                app(SeekerCvService::class)->generate($seeker, []);
            }
        }

        foreach (Company::query()->whereIn('email', [
            'company.tech.demo@careerhub.test', 'company.engineering.demo@careerhub.test',
            'company.medical.demo@careerhub.test', 'company.unverified.demo@careerhub.test',
        ])->get() as $company) {
            $logoPath = 'demo/companies/'.$company->company_id.'/logo.svg';
            if (! Storage::disk('public')->exists($logoPath)) {
                $initial = mb_strtoupper(mb_substr($company->company_name, 5, 1));
                Storage::disk('public')->put($logoPath, '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><rect width="128" height="128" rx="22" fill="#2B362E"/><text x="64" y="84" text-anchor="middle" fill="#FAF9F5" font-family="Arial" font-size="58">'.$initial.'</text></svg>');
            }
            if (! $company->logo_url) {
                $company->logo_url = Storage::disk('public')->url($logoPath);
                $company->save();
            }
            $documentPath = 'company-verification/'.$company->company_id.'/sample-verification.pdf';
            if (! $company->hasVerificationDocument() || $company->verification_document_path === $documentPath) {
                $pdf = Pdf::loadView('pdf.demo-verification', [
                    'company' => $company,
                    'referenceId' => 'CH-DEMO-'.str_pad((string) $company->company_id, 6, '0', STR_PAD_LEFT),
                ])->setPaper('a4');
                if (! Storage::disk('local')->put($documentPath, $pdf->output())) {
                    throw new \RuntimeException('Could not store the demo verification PDF.');
                }
                $company->verification_document_path = $documentPath;
                $company->save();
            }
        }

        $notificationOwner = Seeker::query()->where('email', 'seeker.tech.demo@careerhub.test')->firstOrFail();
        for ($number = 1; $number <= 27; $number++) {
            $notificationOwner->notifications()->firstOrCreate(
                ['type' => 'demo_activity', 'title' => 'Demo hiring update '.$number],
                ['message' => 'A sample hiring update is available to review.', 'data' => ['demo' => true, 'sequence' => $number]],
            );
        }
    }
}
