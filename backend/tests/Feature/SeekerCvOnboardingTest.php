<?php

namespace Tests\Feature;

use App\Models\Seeker;
use App\Services\ResumeTextExtractor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class SeekerCvOnboardingTest extends TestCase
{
    use RefreshDatabase;

    public function test_cv_generation_rejects_reversed_experience_and_education_dates(): void
    {
        Sanctum::actingAs($this->seeker(), ['role:seeker']);

        $this->postJson('/api/seeker/cv/generate', [
            'experience' => [['title' => 'Intern', 'start_date' => '2025-08-01', 'end_date' => '2025-07-31']],
            'education' => [['degree' => 'BSc', 'start_date' => '2024-09-01', 'end_date' => '2024-08-31']],
        ])->assertStatus(422)
            ->assertJsonValidationErrors(['experience.0.end_date', 'education.0.end_date']);
    }

    public function test_cv_auto_fill_extracts_structured_profile_without_spending_ai_analysis_quota(): void
    {
        Storage::fake('local');
        $seeker = $this->seeker();
        Sanctum::actingAs($seeker, ['role:seeker']);
        $plainText = 'Maya Nasser, Amman, +962 790000000, Software Engineer. Laravel and MySQL. Built APIs.';
        $this->mock(ResumeTextExtractor::class, fn ($mock) => $mock->shouldReceive('extract')->once()->andReturn($plainText));
        config(['services.groq.key' => 'test-groq-key', 'services.groq.model' => 'gpt-oss-20b']);
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => json_encode([
            'full_name' => 'Maya Nasser',
            'headline' => 'Software Engineer',
            'email' => 'maya.cv@example.com',
            'phone' => '+962 790000000',
            'city' => 'Amman, Jordan',
            'linkedin_url' => 'https://linkedin.com/in/maya-nasser',
            'github_url' => 'https://github.com/maya-nasser',
            'portfolio_url' => 'https://maya.example.com',
            'summary' => "Professional Summary\nmaya.cv@example.com\nSoftware engineer with experience building backend APIs.",
            'skills' => ['PHP', 'Laravel', 'MySQL'],
            'education' => [[
                'degree' => 'BSc Computer Science', 'institution' => 'Hashemite University',
                'start_date' => '2022', 'end_date' => '2026',
            ]],
            'experiences' => [[
                'title' => 'Backend Intern', 'company' => 'Northstar',
                'start_date' => '2025', 'end_date' => '2026', 'description' => 'Built REST APIs.',
            ]],
            'projects' => [[
                'title' => 'Recruitment App', 'organization' => 'University Project', 'date_range' => '2025',
                'bullets' => ['Created a job matching prototype.'],
            ]],
            'certificates' => [['title' => 'Cloud Foundations', 'issuer' => 'University', 'date' => '2025']],
            'languages' => [['name' => 'Arabic', 'level' => 'Native']],
        ], JSON_THROW_ON_ERROR)]]]], 200)]);

        $response = $this->postJson('/api/seeker/cv/auto-fill', [
            'resume' => UploadedFile::fake()->create('maya-resume.pdf', 120, 'application/pdf'),
        ])->assertOk()
            ->assertJsonPath('data.biography', 'Software engineer with experience building backend APIs.')
            ->assertJsonPath('data.headline', 'Software Engineer')
            ->assertJsonPath('data.portfolio_url', 'https://maya.example.com')
            ->assertJsonPath('data.cv_import.full_name', 'Maya Nasser')
            ->assertJsonPath('data.cv_import.email', 'maya.cv@example.com')
            ->assertJsonPath('data.phone', '+962 790000000')
            ->assertJsonPath('data.city', 'Amman, Jordan')
            ->assertJsonPath('data.education.0.institution', 'Hashemite University')
            ->assertJsonPath('data.skills_grouped.0.items.1', 'Laravel')
            ->assertJsonPath('data.experience.0.title', 'Backend Intern')
            ->assertJsonPath('data.projects.0.title', 'Recruitment App')
            ->assertJsonPath('data.certifications.0.title', 'Cloud Foundations')
            ->assertJsonPath('data.languages.0.language', 'Arabic')
            ->assertJsonMissingPath('data.parsed_cv_text');

        $saved = $seeker->fresh();
        $this->assertSame(1, (int) $saved->free_ai_uses_remaining);
        $this->assertSame($seeker->email, $saved->email);
        $this->assertSame($plainText, $saved->parsed_cv_text);
        $this->assertGreaterThan(0, (int) $saved->profile_strength);
        Storage::disk('local')->assertExists($response->json('data.cv_path'));
        Http::assertSent(fn ($request): bool => $request['model'] === 'openai/gpt-oss-20b');
        $this->getJson('/api/seeker/profile')->assertOk()
            ->assertJsonPath('data.certifications.0.issuer', 'University')
            ->assertJsonPath('data.languages.0.proficiency', 'Native');
    }

    public function test_builder_generates_a_private_a4_pdf_and_downloads_only_the_active_generated_cv(): void
    {
        Storage::fake('local');
        $seeker = $this->seeker();
        Sanctum::actingAs($seeker, ['role:seeker']);

        $this->postJson('/api/seeker/cv/generate', ['phone' => '+962 790000000'])
            ->assertUnprocessable()->assertJsonValidationErrors('phone');

        $response = $this->postJson('/api/seeker/cv/generate', [
            'full_name' => 'Maya CV',
            'email' => 'maya.cv@example.com',
            'bio' => 'Computer science graduate and backend developer.',
            'phone' => '0790000000',
            'city' => 'Amman, Jordan',
            'linkedin_url' => 'https://linkedin.com/in/maya-nasser',
            'github_url' => 'https://github.com/maya-nasser',
            'education' => [[
                'degree' => 'BSc Computer Science', 'institution' => 'Hashemite University', 'location' => 'Zarqa',
                'start_date' => '2022', 'end_date' => '2026', 'details' => 'Very good GPA',
            ]],
            'skills_grouped' => [['category' => 'Programming Languages', 'items' => ['PHP.', 'Laravel.,', 'MySQL']]],
            'experience' => [[
                'title' => 'Backend Intern', 'organization' => 'Northstar', 'location' => 'Amman',
                'start_date' => 'Jun 2025', 'end_date' => 'Aug 2025', 'bullets' => ['Description: Built and maintained REST APIs. [GitHub]'],
            ], [
                'title' => 'Work Experiences:', 'bullets' => ['Description:'],
            ]],
            'projects' => [[
                'title' => 'Recruitment App', 'organization' => 'University Project', 'date_range' => '2025',
                'bullets' => ['Description: Created a job matching prototype.'],
            ]],
            'certifications' => [['title' => 'Cloud Foundations', 'issuer' => 'University']],
            'languages' => [['language' => 'English', 'proficiency' => 'Advanced']],
        ])->assertOk()
            ->assertJsonPath('data.profile.has_cv', true)
            ->assertJsonPath('data.profile.education.0.degree', 'BSc Computer Science')
            ->assertJsonPath('data.profile.skills_grouped.0.items.0', 'PHP')
            ->assertJsonPath('data.profile.skills_grouped.0.items.1', 'Laravel')
            ->assertJsonCount(1, 'data.profile.experience')
            ->assertJsonPath('data.profile.experience.0.bullets.0', 'Built and maintained REST APIs.')
            ->assertJsonPath('data.profile.projects.0.bullets.0', 'Created a job matching prototype.')
            ->assertJsonPath('data.profile.projects.0.description', 'Created a job matching prototype.')
            ->assertJsonPath('data.profile.github_url', 'https://github.com/maya-nasser')
            ->assertJsonPath('data.profile.certifications.0.title', 'Cloud Foundations')
            ->assertJsonPath('data.profile.languages.0.language', 'English');

        $this->assertStringContainsString('Cloud Foundations University', $seeker->fresh()->parsed_cv_text);
        $this->assertStringContainsString('Maya CV', $seeker->fresh()->parsed_cv_text);
        $this->assertStringContainsString('maya.cv@example.com', $seeker->fresh()->parsed_cv_text);
        $this->assertSame($seeker->email, $seeker->fresh()->email);
        $this->getJson('/api/seeker/profile')->assertOk()
            ->assertJsonPath('data.projects.0.description', 'Created a job matching prototype.');
        $path = $seeker->fresh()->cv_path;
        $this->assertStringContainsString('/generated-cv-', $path);
        $this->assertStringEndsWith('.pdf', $path);
        Storage::disk('local')->assertExists($path);
        $this->assertStringStartsWith('%PDF-', Storage::disk('local')->get($path));
        $pdfText = (new \Smalot\PdfParser\Parser)->parseContent(Storage::disk('local')->get($path))->getText();
        $this->assertStringContainsString('Work Experience and Internships', $pdfText);
        $this->assertStringContainsString('Projects and Achievements', $pdfText);
        $this->assertStringNotContainsString('PHP.,', $pdfText);
        $this->assertStringNotContainsString('Description:', $pdfText);
        $this->assertStringNotContainsString('[GitHub]', $pdfText);
        $this->assertStringNotContainsString('Work Experiences:', $pdfText);
        $this->assertSame($response->json('data.download_url'), route('api.seeker.cv.download'));

        $download = $this->get('/api/seeker/cv/download')->assertOk();
        $this->assertStringStartsWith('%PDF-', $download->streamedContent());
    }

    public function test_long_cv_uses_multiple_pages_without_losing_later_sections(): void
    {
        Storage::fake('local');
        $seeker = $this->seeker();
        Sanctum::actingAs($seeker, ['role:seeker']);

        $experience = [];
        for ($number = 1; $number <= 9; $number++) {
            $experience[] = [
                'title' => 'Software Engineer '.$number,
                'organization' => 'Company '.$number,
                'start_date' => '2022',
                'end_date' => '2023',
                'bullets' => [
                    'Built reliable backend services for recruiting teams and their candidates.',
                    'Improved reporting, testing, and documentation across the hiring workflow.',
                    'Worked with designers and engineers to deliver accessible product updates.',
                ],
            ];
        }

        $this->postJson('/api/seeker/cv/generate', [
            'full_name' => 'Maya Nasser',
            'email' => 'maya.cv@example.com',
            'bio' => 'Software engineer focused on reliable applications and thoughtful collaboration.',
            'experience' => $experience,
            'education' => [['institution' => 'Hashemite University', 'degree' => 'Computer Science']],
            'skills_grouped' => [['category' => 'Technical Skills', 'items' => ['PHP', 'Laravel', 'MySQL']]],
            'projects' => [['title' => 'Career Portal', 'bullets' => ['Built a job matching interface.']]],
        ])->assertOk();

        $pdf = (new \Smalot\PdfParser\Parser)->parseContent(Storage::disk('local')->get($seeker->fresh()->cv_path));
        $this->assertGreaterThanOrEqual(2, count($pdf->getPages()));
        $this->assertStringContainsString('Software Engineer 9', $pdf->getText());
        $this->assertStringContainsString('Career Portal', $pdf->getText());
    }

    public function test_auto_fill_uses_a_local_fallback_when_groq_key_is_missing(): void
    {
        Storage::fake('local');
        $seeker = $this->seeker();
        $seeker->update(['languages' => [['language' => 'Arabic', 'proficiency' => 'Native']]]);
        Sanctum::actingAs($seeker, ['role:seeker']);
        $this->mock(ResumeTextExtractor::class, fn ($mock) => $mock->shouldReceive('extract')->once()->andReturn('Maya Nasser | Amman | +962 790000000 | https://github.com/maya-nasser'));
        config(['services.groq.key' => '']);
        Http::fake();

        $this->postJson('/api/seeker/cv/auto-fill', [
            'resume' => UploadedFile::fake()->create('maya-resume.docx', 120, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
        ])->assertOk()->assertJsonPath('data.phone', '+962 790000000')
            ->assertJsonPath('data.github_url', 'https://github.com/maya-nasser')
            ->assertJsonPath('data.bio', '')
            ->assertJsonPath('data.languages.0.language', 'Arabic');
        Http::assertNothingSent();
        $this->assertSame(1, (int) $seeker->fresh()->free_ai_uses_remaining);
    }

    public function test_fallback_separates_contact_headline_summary_and_sections(): void
    {
        Storage::fake('local');
        $seeker = $this->seeker();
        Sanctum::actingAs($seeker, ['role:seeker']);
        config(['services.groq.key' => '']);
        Http::fake();
        $resume = implode("\n", [
            'Maya Nasser',
            'Software Engineer',
            'maya.cv@example.com',
            'Phone: +962 790000000',
            'City: Amman',
            'https://linkedin.com/in/maya-nasser',
            'Professional Summary',
            'Backend developer focused on reliable APIs and teamwork.',
            'Experience',
            'Backend Intern — Northstar',
            '• Built REST APIs.',
            'Education',
            'BSc Computer Science — Hashemite University',
            'Skills',
            'PHP, Laravel, MySQL',
            'Languages',
            'Arabic: Native',
            'Certifications',
            'Cloud Foundations | University | 2025',
        ]);
        $this->mock(ResumeTextExtractor::class, fn ($mock) => $mock->shouldReceive('extract')->once()->andReturn($resume));

        $this->postJson('/api/seeker/cv/auto-fill', [
            'resume' => UploadedFile::fake()->create('maya.pdf', 120, 'application/pdf'),
        ])->assertOk()
            ->assertJsonPath('data.cv_import.full_name', 'Maya Nasser')
            ->assertJsonPath('data.cv_import.email', 'maya.cv@example.com')
            ->assertJsonPath('data.headline', 'Software Engineer')
            ->assertJsonPath('data.phone', '+962 790000000')
            ->assertJsonPath('data.city', 'Amman')
            ->assertJsonPath('data.linkedin_url', 'https://linkedin.com/in/maya-nasser')
            ->assertJsonPath('data.bio', 'Backend developer focused on reliable APIs and teamwork.')
            ->assertJsonPath('data.skills.1', 'Laravel')
            ->assertJsonPath('data.experience.0.organization', 'Northstar')
            ->assertJsonPath('data.education.0.institution', 'Hashemite University')
            ->assertJsonPath('data.languages.0.language', 'Arabic')
            ->assertJsonPath('data.certifications.0.title', 'Cloud Foundations');
        $this->assertSame($seeker->email, $seeker->fresh()->email);
        Http::assertNothingSent();
    }

    public function test_fallback_finds_education_without_a_heading_and_merges_wrapped_bullets(): void
    {
        Storage::fake('local');
        $seeker = $this->seeker();
        Sanctum::actingAs($seeker, ['role:seeker']);
        config(['services.groq.key' => '']);
        Http::fake();
        $resume = implode("\n", [
            'Maya Nasser',
            'Experience & Internship',
            'Backend Intern — Northstar',
            '• Built services with Laravel and',
            'MySQL.',
            '• Added role-based',
            'access control.',
            'Hashemite University (2022–2026): Bachelor of Computer Science',
            'Projects',
            'Career Portal — University Project',
        ]);
        $this->mock(ResumeTextExtractor::class, fn ($mock) => $mock->shouldReceive('extract')->once()->andReturn($resume));

        $this->postJson('/api/seeker/cv/auto-fill', [
            'resume' => UploadedFile::fake()->create('maya.pdf', 120, 'application/pdf'),
        ])->assertOk()
            ->assertJsonCount(1, 'data.experience')
            ->assertJsonPath('data.experience.0.bullets.0', 'Built services with Laravel and MySQL.')
            ->assertJsonPath('data.experience.0.bullets.1', 'Added role-based access control.')
            ->assertJsonPath('data.education.0.institution', 'Hashemite University')
            ->assertJsonPath('data.education.0.degree', 'Bachelor of Computer Science')
            ->assertJsonPath('data.education.0.start_date', '2022')
            ->assertJsonPath('data.education.0.end_date', '2026');
        Http::assertNothingSent();
    }

    public function test_empty_ai_contact_fields_do_not_erase_saved_profile_values(): void
    {
        Storage::fake('local');
        $seeker = $this->seeker();
        $seeker->update([
            'headline' => 'Backend Developer', 'phone' => '+962 790000000',
            'city' => 'Amman', 'linkedin_url' => 'https://linkedin.com/in/maya',
            'portfolio_url' => 'https://maya.example.com',
        ]);
        Sanctum::actingAs($seeker, ['role:seeker']);
        config(['services.groq.key' => 'test-groq-key']);
        $this->mock(ResumeTextExtractor::class, fn ($mock) => $mock->shouldReceive('extract')->once()->andReturn("Summary\nBackend developer."));
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => json_encode([
            'full_name' => '', 'headline' => '', 'email' => '', 'phone' => '', 'city' => '',
            'linkedin_url' => '', 'github_url' => '', 'portfolio_url' => '',
            'summary' => 'Backend developer.', 'skills' => [], 'experiences' => [],
            'education' => [], 'languages' => [], 'certificates' => [], 'projects' => [],
        ], JSON_THROW_ON_ERROR)]]]], 200)]);

        $this->postJson('/api/seeker/cv/auto-fill', [
            'resume' => UploadedFile::fake()->create('maya.pdf', 120, 'application/pdf'),
        ])->assertOk()
            ->assertJsonPath('data.headline', 'Backend Developer')
            ->assertJsonPath('data.phone', '+962 790000000')
            ->assertJsonPath('data.city', 'Amman')
            ->assertJsonPath('data.linkedin_url', 'https://linkedin.com/in/maya')
            ->assertJsonPath('data.portfolio_url', 'https://maya.example.com')
            ->assertJsonPath('data.bio', 'Backend developer.');
    }

    public function test_auto_fill_stops_summary_at_competencies_and_keeps_later_sections(): void
    {
        Storage::fake('local');
        $seeker = $this->seeker();
        Sanctum::actingAs($seeker, ['role:seeker']);
        config(['services.groq.key' => 'test-groq-key']);
        $resume = implode("\n", [
            'Maya Nasser',
            'Professional Summary',
            'Software graduate building reliable web applications.',
            'Core Competencies',
            'PHP, Laravel',
            'Tools: Git, Docker',
            'Professional Experience',
            'Backend Intern — Northstar',
            '• Built REST APIs.',
            'Academic Projects',
            'Career Portal — University',
            '• Built a job search interface.',
        ]);
        $this->mock(ResumeTextExtractor::class, fn ($mock) => $mock->shouldReceive('extract')->once()->andReturn($resume));
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => json_encode([
            'full_name' => 'Maya Nasser', 'headline' => '', 'email' => '', 'phone' => '', 'city' => '',
            'linkedin_url' => '', 'github_url' => '', 'portfolio_url' => '',
            'summary' => "Software graduate building reliable web applications.\nCore Competencies\nPHP, Laravel\nTools: Git, Docker\nProfessional Experience\nBackend Intern — Northstar\nAcademic Projects\nCareer Portal — University",
            'skills' => [], 'experiences' => [], 'education' => [], 'languages' => [], 'certificates' => [], 'projects' => [],
        ], JSON_THROW_ON_ERROR)]]]], 200)]);

        $this->postJson('/api/seeker/cv/auto-fill', [
            'resume' => UploadedFile::fake()->create('maya.pdf', 120, 'application/pdf'),
        ])->assertOk()
            ->assertJsonPath('data.bio', 'Software graduate building reliable web applications.')
            ->assertJsonPath('data.skills.0', 'PHP')
            ->assertJsonPath('data.skills.2', 'Git')
            ->assertJsonPath('data.experience.0.title', 'Backend Intern')
            ->assertJsonPath('data.projects.0.title', 'Career Portal');
    }

    public function test_auto_fill_keeps_experience_dates_projects_and_personal_details_out_of_skills(): void
    {
        Storage::fake('local');
        $seeker = $this->seeker();
        Sanctum::actingAs($seeker, ['role:seeker']);
        config(['services.groq.key' => 'test-groq-key']);
        $resume = implode("\n", [
            'Ahmad Bata',
            'Professional Summary',
            'Software graduate building practical applications.',
            'Education',
            'BSc Computer Science — Hashemite University',
            'Oct 2022 –',
            'Jun 2026',
            'Core Competencies',
            'SQL., API Integration.,',
            'Experience & Internship',
            'Backend Intern — Northstar',
            'Oct 2022 –',
            'Jun 2026',
            '• Built REST APIs.',
            'Software Engineer — Example Co',
            'June 2025 – Aug 2025',
            '• Delivered a web service.',
            'Academic Projects',
            'Career Portal — University',
            '2025 – 2026',
            '• Built job search features.',
            'Personal Information',
            'Nationality: Jordanian',
        ]);
        $this->mock(ResumeTextExtractor::class, fn ($mock) => $mock->shouldReceive('extract')->once()->andReturn($resume));
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => json_encode([
            'full_name' => 'Ahmad Bata', 'headline' => '', 'email' => '', 'phone' => '', 'city' => '',
            'linkedin_url' => '', 'github_url' => '', 'portfolio_url' => '',
            'summary' => "Software graduate building practical applications.\nExperience & Internship\nBackend Intern — Northstar",
            'skills' => ['SQL.', 'API Integration.', 'Experience & Internship'],
            'experiences' => [], 'education' => [], 'languages' => [], 'certificates' => [], 'projects' => [],
        ], JSON_THROW_ON_ERROR)]]]], 200)]);

        $this->postJson('/api/seeker/cv/auto-fill', [
            'resume' => UploadedFile::fake()->create('ahmad.pdf', 120, 'application/pdf'),
        ])->assertOk()
            ->assertJsonPath('data.bio', 'Software graduate building practical applications.')
            ->assertJsonPath('data.skills.0', 'SQL')
            ->assertJsonPath('data.skills.1', 'API Integration')
            ->assertJsonCount(2, 'data.skills')
            ->assertJsonPath('data.experience.0.title', 'Backend Intern')
            ->assertJsonPath('data.experience.0.start_date', 'Oct 2022')
            ->assertJsonPath('data.experience.0.end_date', 'Jun 2026')
            ->assertJsonPath('data.experience.1.start_date', 'June 2025')
            ->assertJsonPath('data.experience.1.end_date', 'Aug 2025')
            ->assertJsonPath('data.education.0.institution', 'Hashemite University')
            ->assertJsonPath('data.education.0.start_date', 'Oct 2022')
            ->assertJsonPath('data.education.0.end_date', 'Jun 2026')
            ->assertJsonPath('data.projects.0.title', 'Career Portal')
            ->assertJsonPath('data.projects.0.date_range', '2025 – 2026')
            ->assertJsonCount(1, 'data.projects');
    }

    public function test_plain_upload_can_save_credentials_without_erasing_omitted_sections(): void
    {
        Storage::fake('local');
        $seeker = $this->seeker();
        $seeker->update(['certifications' => [['title' => 'Existing certification']]]);
        Sanctum::actingAs($seeker, ['role:seeker']);
        $this->mock(ResumeTextExtractor::class, fn ($mock) => $mock->shouldReceive('extract')->twice()->andReturn('Resume text.'));

        $this->post('/api/seeker/cv', [
            'resume' => UploadedFile::fake()->create('resume.pdf', 120, 'application/pdf'),
            'languages' => '[{"language":"Arabic","proficiency":"Native"}]',
        ], ['Accept' => 'application/json'])->assertOk()
            ->assertJsonPath('data.languages.0.language', 'Arabic')
            ->assertJsonPath('data.certifications.0.title', 'Existing certification');

        $this->post('/api/seeker/cv', [
            'resume' => UploadedFile::fake()->create('resume.pdf', 120, 'application/pdf'),
            'certifications' => '[]',
        ], ['Accept' => 'application/json'])->assertOk()
            ->assertJsonPath('data.certifications', []);
        $this->assertSame('Arabic', $seeker->fresh()->languages[0]['language']);
    }

    public function test_rewrite_spends_one_use_and_blocks_exhausted_accounts_before_calling_groq(): void
    {
        $this->postJson('/api/seeker/cv/rewrite')->assertUnauthorized();
        $seeker = $this->seeker();
        Sanctum::actingAs($seeker, ['role:seeker']);
        config(['services.groq.key' => 'test-groq-key']);
        Http::fake(['api.groq.com/*' => Http::response(['choices' => [['message' => ['content' => '{"rewritten_text":"Built and maintained REST APIs."}']]]])]);

        $this->postJson('/api/seeker/cv/rewrite', ['section' => 'experience', 'text' => str_repeat('x', 1001)])
            ->assertUnprocessable()->assertJsonValidationErrors('text');
        $payload = ['section' => 'summary', 'text' => 'built and maintained REST APIs', 'role' => 'Intern', 'category' => 'Technology'];
        $this->postJson('/api/seeker/cv/rewrite', $payload)->assertOk()
            ->assertJsonPath('data.rewritten_text', 'Built and maintained REST APIs.')
            ->assertJsonPath('data.source', 'ai')->assertJsonPath('data.free_ai_uses_remaining', 0);
        $this->postJson('/api/seeker/cv/rewrite', $payload)->assertStatus(402)
            ->assertJsonPath('code', 'AI_QUOTA_EXCEEDED')->assertJsonStructure(['errors' => ['upgrade_plans']]);
        Http::assertSentCount(1);
        Http::assertSent(fn ($request): bool => json_decode($request['messages'][1]['content'], true) === $payload);
        $this->assertSame('', $seeker->fresh()->biography);
    }

    public function test_rate_limited_rewrite_falls_back_to_safe_bullet_edits_for_pro_accounts(): void
    {
        $seeker = $this->seeker();
        $seeker->update(['plan' => 'pro', 'plan_expires_at' => now()->addDay(), 'free_ai_uses_remaining' => 0]);
        Sanctum::actingAs($seeker, ['role:seeker']);
        config(['services.groq.key' => 'test-groq-key']);
        Http::fake(['api.groq.com/*' => Http::response([], 429)]);

        $this->postJson('/api/seeker/cv/rewrite', [
            'section' => 'experience', 'text' => "- built  APIs\n• documented endpoints",
        ])->assertOk()->assertJsonPath('data.source', 'fallback')
            ->assertJsonPath('data.rewritten_text', "Built APIs.\nDocumented endpoints.")
            ->assertJsonPath('data.free_ai_uses_remaining', 0);
        Http::assertSentCount(1);
    }

    private function seeker(): Seeker
    {
        return Seeker::query()->create([
            'first name' => 'Maya', 'last name' => 'Nasser', 'email' => 'maya-'.uniqid().'@example.com',
            'hashed password' => '', 'password' => 'secret-password', 'headline' => '', 'biography' => '',
            'resume url' => '', 'linkedIn url' => '', 'skills' => '[]', 'location' => '', 'major' => '',
        ]);
    }
}
