<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\CareerPath;
use App\Models\Company;
use App\Models\JobPost;
use App\Models\Major;
use App\Models\MajorCourse;
use App\Models\Plan;
use App\Models\Seeker;
use Database\Seeders\HuItStudyPlanSeeder;
use Database\Seeders\PlansSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PhaseTwoAcademicApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->seed(HuItStudyPlanSeeder::class);
    }

    public function test_academic_matches_use_explicit_courses_and_current_student_profile(): void
    {
        $major = Major::where('code', 'CS')->firstOrFail();
        $otherMajor = Major::where('code', 'SE')->firstOrFail();
        $path = CareerPath::where('slug', 'fullstack')->firstOrFail();
        $courses = $otherMajor->majorCourses()->whereIn('course_id', $major->majorCourses()->pluck('course_id'))
            ->with('course')->limit(4)->get()
            ->map(fn ($row) => $row->course->code)->all();
        $this->assertCount(4, $courses);
        $student = $this->student();
        $company = $this->company('verified');
        $company->update(['provider_type' => 'internship_provider', 'is_active' => true]);

        Sanctum::actingAs($company, ['role:company']);
        $payload = [
            'title' => 'Practical training', 'content' => 'Work with the team',
            'target_major_codes' => ['CS'], 'target_career_path_slugs' => ['fullstack'],
            'cover_image' => $this->cover(), 'technologies' => ['.NET', 'C#', 'C++'],
            'required_academic_course_codes' => $courses,
        ];
        $this->postJson('/api/company/jobs', array_replace($payload, ['required_academic_course_codes' => [$courses[0], $courses[0]]]))
            ->assertUnprocessable()->assertJsonValidationErrors('required_academic_course_codes.1');
        $this->postJson('/api/company/jobs', array_replace($payload, ['required_academic_course_codes' => ['UNKNOWN']]))
            ->assertUnprocessable()->assertJsonValidationErrors('required_academic_course_codes.0');
        $postId = $this->postJson('/api/company/jobs', $payload)->assertCreated()
            ->assertJsonPath('data.required_academic_course_codes', $courses)->json('data.id');
        $this->putJson('/api/company/jobs/'.$postId, ['title' => 'Updated training'])->assertOk()
            ->assertJsonPath('data.required_academic_course_codes', $courses);
        $this->postJson('/api/seeker/academic-matches', ['opportunity_ids' => [$postId]])->assertForbidden();

        Sanctum::actingAs($student, ['role:seeker']);
        $url = '/api/seeker/academic-matches';
        $request = ['opportunity_ids' => [$postId]];
        $this->postJson($url, $request)->assertOk()->assertJsonPath('data.items.0.available', false)
            ->assertJsonPath('data.items.0.score', null);
        $this->putJson('/api/seeker/academic-profile', [
            'major_id' => $major->id, 'target_career_path_id' => $path->id,
            'completed_credit_hours' => 0, 'completed_course_codes' => $courses,
        ])->assertOk();
        $first = $this->postJson($url, $request)->assertOk()
            ->assertJsonPath('data.items.0.score', 100)
            ->assertJsonPath('data.items.0.path_points', 50)
            ->assertJsonPath('data.items.0.course_points', 40)
            ->assertJsonPath('data.items.0.major_points', 10);
        $this->assertSame($first->json('data.items'), $this->postJson($url, $request)->assertOk()->json('data.items'));
        JobPost::whereKey($postId)->update(['target_major_codes' => [$otherMajor->code]]);
        $this->postJson($url, $request)->assertOk()
            ->assertJsonPath('data.items.0.score', 90)
            ->assertJsonPath('data.items.0.major_points', 0)
            ->assertJsonCount(4, 'data.items.0.completed_required_course_codes');
        $this->getJson('/api/opportunities?career_path=fullstack')->assertOk()
            ->assertJsonPath('data.items.0.id', $postId);
        $this->getJson('/api/seeker/elective-recommendations')->assertOk()
            ->assertJsonPath('data.internships.0.id', $postId);
        $this->postJson('/api/jobs/'.$postId.'/apply')->assertCreated();
        $student->update(['completed_course_codes' => array_slice($courses, 0, 3)]);
        $this->postJson($url, $request)->assertOk()
            ->assertJsonPath('data.items.0.score', 80)
            ->assertJsonPath('data.items.0.course_points', 30)
            ->assertJsonPath('data.items.0.missing_required_course_codes.0', $courses[3]);
        $student->update(['completed_course_codes' => []]);
        JobPost::whereKey($postId)->update(['target_major_codes' => [$major->code]]);
        $this->postJson($url, $request)->assertOk()
            ->assertJsonPath('data.items.0.score', 60)
            ->assertJsonPath('data.items.0.course_points', 0);
        $student->update(['completed_course_codes' => $courses]);
        $student->update(['target_career_path_id' => CareerPath::where('slug', 'mobile')->firstOrFail()->id]);
        $this->postJson($url, $request)->assertOk()->assertJsonPath('data.items.0.score', 50);
        $this->postJson($url, ['opportunity_ids' => [$postId, $postId]])->assertUnprocessable();
        $this->postJson($url, ['opportunity_ids' => range(1, 101)])->assertUnprocessable();
        JobPost::whereKey($postId)->update(['status' => 'closed']);
        $this->postJson($url, $request)->assertOk()->assertJsonCount(0, 'data.items');
        JobPost::whereKey($postId)->update(['status' => 'active']);
        $company->update(['verification_status' => 'unverified']);
        $this->postJson($url, $request)->assertOk()->assertJsonCount(0, 'data.items');
    }

    public function test_public_catalog_exposes_six_majors_paths_and_course_source(): void
    {
        $this->assertFalse(Schema::hasColumn('seeker', 'resume url'));
        $this->getJson('/api/majors')->assertOk()->assertJsonCount(6, 'data.items');
        $this->getJson('/api/career-paths')->assertOk()->assertJsonCount(6, 'data.items');
        $this->getJson('/api/majors/CS/courses')->assertOk()
            ->assertJsonPath('data.major.code', 'CS')
            ->assertJsonStructure(['data' => ['source', 'study_plan_edition', 'items' => [['code', 'type', 'prerequisites', 'career_paths']]]]);
        $this->getJson('/api/majors/UNKNOWN/courses')->assertNotFound();
    }

    public function test_opportunity_details_follow_public_listing_visibility(): void
    {
        $company = $this->company('verified');
        $company->update(['provider_type' => 'internship_provider', 'is_active' => true]);
        $post = JobPost::create([
            'company_id' => $company->company_id,
            'title' => 'Practical Training',
            'content' => 'Learn with the team',
            'post_type' => 'internship',
            'status' => 'active',
        ]);

        $listing = $this->getJson('/api/opportunities')->assertOk();
        $details = $this->getJson('/api/opportunities/'.$post->post_id)->assertOk();
        $this->assertSame($listing->json('data.items.0'), $details->json('data'));
        $this->assertArrayNotHasKey('email', $details->json('data.company'));

        Sanctum::actingAs($this->student(), ['role:seeker']);
        $this->getJson('/api/opportunities/'.$post->post_id)->assertOk();
        $this->getJson('/api/opportunities/999999')->assertNotFound();

        $post->update(['status' => 'closed']);
        $this->getJson('/api/opportunities/'.$post->post_id)->assertNotFound();
        $post->update(['status' => 'active', 'post_type' => 'course']);
        $this->getJson('/api/opportunities/'.$post->post_id)->assertNotFound();
        $post->update(['post_type' => 'internship']);
        $company->update(['verification_status' => 'unverified']);
        $this->getJson('/api/opportunities/'.$post->post_id)->assertNotFound();
        $company->update(['verification_status' => 'verified', 'is_active' => false]);
        $this->getJson('/api/opportunities/'.$post->post_id)->assertNotFound();
    }

    public function test_academic_profile_validates_major_courses_and_recommends_without_cv(): void
    {
        $student = $this->student();
        Sanctum::actingAs($student, ['role:seeker']);
        $major = Major::where('code', 'CS')->firstOrFail();
        $path = CareerPath::where('slug', 'fullstack')->firstOrFail();
        $elective = MajorCourse::where('major_id', $major->id)->where('type', 'major_elective')
            ->with('course')->get()->first(fn ($row) => in_array('fullstack', $row->career_paths ?? [], true));
        $this->assertNotNull($elective);

        $payload = [
            'major_id' => $major->id,
            'completed_credit_hours' => 0,
            'completed_course_codes' => [],
            'target_career_path_id' => $path->id,
        ];
        $this->putJson('/api/seeker/academic-profile', array_replace($payload, ['completed_course_codes' => ['UNKNOWN']]))
            ->assertUnprocessable();
        $this->putJson('/api/seeker/academic-profile', $payload)->assertOk()
            ->assertJsonPath('data.major_id', $major->id);
        $this->getJson('/api/seeker/academic-profile')->assertOk()
            ->assertJsonPath('data.completed_credit_hours', 0);
        $locked = $this->getJson('/api/seeker/elective-recommendations')->assertOk()
            ->assertJsonStructure(['data' => ['electives' => ['eligible_now', 'locked_prerequisite', 'already_completed'], 'internships', 'low_cost_courses']]);
        $specialCourse = collect($locked->json('data.electives.locked_prerequisite'))->firstWhere('code', 'special_cs');
        $this->assertSame(90, $specialCourse['missing_credit_hours']);

        $payload['completed_course_codes'] = [$elective->course->code];
        $this->putJson('/api/seeker/academic-profile', $payload)->assertOk();
        $response = $this->getJson('/api/seeker/elective-recommendations')->assertOk();
        $this->assertContains($elective->course->code, array_column($response->json('data.electives.already_completed'), 'code'));
    }

    public function test_course_publication_requires_consent_even_when_an_admin_reopens_a_draft(): void
    {
        $company = $this->company('verified');
        $company->update(['provider_type' => 'course_provider']);
        Sanctum::actingAs($company, ['role:company']);
        $payload = [
            'title' => 'Free course', 'content' => 'Practice',
            'target_major_codes' => ['CS'], 'target_career_path_slugs' => ['fullstack'],
            'cover_image' => $this->cover(), 'technologies' => ['.NET', 'C#', 'C++'],
            'course_fee_amount' => 0, 'course_fee_currency' => 'JOD',
        ];
        $this->postJson('/api/company/jobs', array_diff_key($payload, ['technologies' => true, 'cover_image' => true]))
            ->assertUnprocessable()->assertJsonValidationErrors(['technologies', 'cover_image']);
        $this->postJson('/api/company/jobs', $payload)->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->assertEmpty(Storage::disk('public')->allFiles());
        $draft = $this->postJson('/api/company/jobs', $payload + ['status' => 'closed'])->assertCreated()->json('data.id');
        $url = '/api/company/jobs/'.$draft;
        $this->patchJson($url, ['status' => 'active'])->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->assertNull($company->fresh()->courses_commission_agreed_at);

        $admin = Admin::create(['username' => 'Admin', 'email' => 'admin@example.test', 'role' => 'admin', 'is_active' => true]);
        Sanctum::actingAs($admin, ['role:admin']);
        $this->patchJson('/api/admin/job-posts/'.$draft, ['status' => 'active'])
            ->assertUnprocessable()->assertJsonValidationErrors('status');
        $this->assertSame('closed', JobPost::findOrFail($draft)->status);

        Sanctum::actingAs($company, ['role:company']);
        $this->putJson('/api/company/profile', ['courses_commission_agreed' => true])->assertOk();
        $firstAgreement = $company->fresh()->courses_commission_agreed_at;
        $this->assertNotNull($firstAgreement);
        $this->travel(1)->hour();
        $this->patchJson($url, ['status' => 'active'])->assertOk();
        $this->putJson('/api/company/profile', ['courses_commission_agreed' => true])->assertOk();
        $this->assertEquals($firstAgreement, $company->fresh()->courses_commission_agreed_at);
    }

    public function test_paid_course_prices_require_jod_on_creation_partial_edits_and_reopening(): void
    {
        $company = $this->company('verified');
        $company->update(['provider_type' => 'course_provider', 'courses_commission_agreed_at' => now()]);
        Sanctum::actingAs($company, ['role:company']);
        $input = [
            'title' => 'Course', 'content' => 'Practice',
            'target_major_codes' => ['CS'], 'target_career_path_slugs' => ['fullstack'],
            'cover_image' => $this->cover(), 'technologies' => ['.NET', 'C#', 'C++'],
            'course_fee_amount' => 20, 'course_fee_currency' => 'USD',
        ];
        $this->postJson('/api/company/jobs', $input)->assertUnprocessable()->assertJsonValidationErrors('course_fee_currency');
        $input['course_fee_amount'] = 0;
        $id = $this->postJson('/api/company/jobs', $input)->assertCreated()->json('data.id');
        $url = '/api/company/jobs/'.$id;
        $this->patchJson($url, ['course_fee_amount' => 20])->assertUnprocessable()->assertJsonValidationErrors('course_fee_currency');
        $this->putJson($url, ['course_fee_amount' => 20, 'course_fee_currency' => 'JOD'])->assertOk();
        $this->patchJson($url, ['course_fee_currency' => 'USD'])->assertUnprocessable()->assertJsonValidationErrors('course_fee_currency');
        $this->assertSame('JOD', JobPost::findOrFail($id)->course_fee_currency);

        // A historical price must stay intact until the provider explicitly corrects it.
        $post = JobPost::findOrFail($id);
        $post->update(['course_fee_currency' => 'USD']);
        $this->patchJson($url, ['title' => 'Updated course'])->assertOk();
        $this->patchJson($url, ['status' => 'closed'])->assertOk();
        $this->assertEquals(20, $post->fresh()->course_fee_amount);
        $this->patchJson($url, ['status' => 'active'])->assertUnprocessable()->assertJsonValidationErrors('course_fee_currency');
        $this->assertSame('USD', $post->fresh()->course_fee_currency);
        $this->assertSame('closed', $post->fresh()->status);
        $admin = Admin::create(['username' => 'Admin', 'email' => 'admin@example.test', 'role' => 'admin', 'is_active' => true]);
        Sanctum::actingAs($admin, ['role:admin']);
        $this->patchJson('/api/admin/job-posts/'.$id, ['status' => 'active'])
            ->assertUnprocessable()->assertJsonValidationErrors('course_fee_currency');
        Sanctum::actingAs($company, ['role:company']);
        $this->patchJson($url, ['status' => 'active', 'course_fee_currency' => 'JOD'])->assertOk();
    }

    public function test_verified_provider_opportunities_match_student_targets_and_hide_unverified_posts(): void
    {
        $major = Major::where('code', 'CS')->firstOrFail();
        $path = CareerPath::where('slug', 'fullstack')->firstOrFail();
        $student = $this->student();
        $student->update(['major_id' => $major->id, 'target_career_path_id' => $path->id]);
        $company = $this->company('verified');
        Sanctum::actingAs($company, ['role:company']);

        $this->putJson('/api/company/profile', ['provider_type' => 'course_provider', 'courses_commission_agreed' => true])->assertOk()
            ->assertJsonPath('data.provider_type', 'course_provider');
        $payload = [
            'title' => 'Web Skills', 'content' => 'Practical web course',
            'target_major_codes' => ['CS'], 'target_career_path_slugs' => ['fullstack'],
            'cover_image' => $this->cover(), 'technologies' => ['.NET', 'C#', 'C++'],
            'course_fee_amount' => 25, 'course_fee_currency' => 'JOD',
        ];
        $this->postJson('/api/company/jobs', array_diff_key($payload, ['course_fee_amount' => true]))
            ->assertUnprocessable()->assertJsonValidationErrors('course_fee_amount');
        $post = $this->postJson('/api/company/jobs', $payload)->assertCreated()
            ->assertJsonPath('data.provider_type', 'course_provider')
            ->assertJsonPath('data.course_fee_currency', 'JOD');
        $this->getJson('/api/company/jobs')->assertOk()->assertJsonPath('data.items.0.id', $post->json('data.id'))
            ->assertJsonPath('data.items.0.cover_image_url', $post->json('data.cover_image_url'))
            ->assertJsonPath('data.items.0.technologies', ['.NET', 'C#', 'C++']);

        Sanctum::actingAs($this->company('verified'), ['role:company']);
        $this->patchJson('/api/company/jobs/'.$post->json('data.id'), ['title' => 'Changed'])->assertNotFound();

        Sanctum::actingAs($student, ['role:seeker']);
        $this->getJson('/api/seeker/elective-recommendations')->assertOk()
            ->assertJsonPath('data.low_cost_courses.0.title', 'Web Skills')
            ->assertJsonPath('data.low_cost_courses.0.technologies', $payload['technologies']);
        $this->putJson('/api/seeker/saved-opportunities/'.$post->json('data.id'))->assertOk();
        $this->getJson('/api/seeker/saved-opportunities')->assertOk()
            ->assertJsonPath('data.items.0.opportunity.cover_image_url', $post->json('data.cover_image_url'))
            ->assertJsonPath('data.items.0.opportunity.technologies', $payload['technologies']);
        $this->getJson('/api/opportunities?provider_type=course_provider&major=CS&career_path=fullstack')
            ->assertOk()->assertJsonPath('data.items.0.title', 'Web Skills');
        $this->getJson('/api/opportunities?major=BIT')->assertOk()->assertJsonPath('data.pagination.total', 0);

        $company->update(['verification_status' => 'unverified']);
        $this->getJson('/api/opportunities')->assertOk()->assertJsonPath('data.pagination.total', 0);
    }

    public function test_guest_and_seeker_opportunity_pages_keep_filters_and_metadata(): void
    {
        $trainingProvider = $this->company('verified');
        $trainingProvider->update(['provider_type' => 'internship_provider']);
        $courseProvider = $this->company('verified');
        $courseProvider->update(['provider_type' => 'course_provider']);

        foreach (range(1, 5) as $number) {
            JobPost::create([
                'company_id' => $trainingProvider->company_id,
                'title' => 'Web training '.$number,
                'content' => 'Practical web work',
                'post_type' => 'internship',
                'status' => 'active',
                'target_major_codes' => ['CS'],
                'target_career_path_slugs' => ['fullstack'],
            ]);
        }
        foreach (range(1, 5) as $number) {
            JobPost::create([
                'company_id' => $courseProvider->company_id,
                'title' => 'Web course '.$number,
                'content' => 'Practical web work',
                'post_type' => 'course',
                'status' => 'active',
                'target_major_codes' => ['CS'],
                'target_career_path_slugs' => ['fullstack'],
            ]);
        }

        $url = '/api/opportunities?provider_type=internship_provider&major=CS&career_path=fullstack&search=Web&per_page=4&page=2';
        $this->getJson($url)->assertOk()
            ->assertJsonCount(1, 'data.items')
            ->assertJsonPath('data.pagination.current_page', 2)
            ->assertJsonPath('data.pagination.last_page', 2)
            ->assertJsonPath('data.pagination.per_page', 4)
            ->assertJsonPath('data.pagination.total', 5)
            ->assertJsonPath('data.items.0.provider_type', 'internship_provider');

        Sanctum::actingAs($this->student(), ['role:seeker']);
        $this->getJson($url)->assertOk()->assertJsonPath('data.pagination.total', 5);
        $this->getJson('/api/opportunities?provider_type=course_provider&search=Web&per_page=4&page=2')
            ->assertOk()->assertJsonCount(1, 'data.items')
            ->assertJsonPath('data.pagination.current_page', 2)
            ->assertJsonPath('data.pagination.last_page', 2)
            ->assertJsonPath('data.pagination.total', 5);
        $this->getJson('/api/opportunities?per_page=101')->assertUnprocessable();
        $this->getJson('/api/opportunities?page=0')->assertUnprocessable();
    }

    public function test_career_path_discovery_includes_shared_targets_and_allows_other_field_applications(): void
    {
        $trainingProvider = $this->company('verified');
        $trainingProvider->update(['provider_type' => 'internship_provider']);
        $courseProvider = $this->company('verified');
        $courseProvider->update(['provider_type' => 'course_provider']);

        foreach ([
            ['Mobile training', ['mobile']],
            ['Cyber training', ['cybersecurity']],
            ['Shared training', ['mobile', 'cybersecurity']],
        ] as [$title, $paths]) {
            JobPost::create([
                'company_id' => $trainingProvider->company_id,
                'title' => $title,
                'content' => 'Practical training',
                'post_type' => 'internship',
                'status' => 'active',
                'target_career_path_slugs' => $paths,
            ]);
        }
        JobPost::create([
            'company_id' => $courseProvider->company_id,
            'title' => 'Mobile course',
            'content' => 'Practical course',
            'post_type' => 'course',
            'status' => 'active',
            'target_career_path_slugs' => ['mobile'],
            'course_fee_amount' => 0,
            'course_fee_currency' => 'JOD',
        ]);

        $student = $this->student();
        Sanctum::actingAs($student, ['role:seeker']);
        $student->update(['target_career_path_id' => CareerPath::where('slug', 'mobile')->value('id')]);

        $this->getJson('/api/opportunities?provider_type=internship_provider&career_path=mobile&per_page=1')
            ->assertOk()->assertJsonPath('data.pagination.total', 2)->assertJsonPath('data.pagination.last_page', 2);
        $this->getJson('/api/opportunities?provider_type=course_provider&career_path=mobile')
            ->assertOk()->assertJsonPath('data.pagination.total', 1)->assertJsonPath('data.items.0.title', 'Mobile course');
        $this->getJson('/api/opportunities?search=Cyber&career_path=mobile')
            ->assertOk()->assertJsonPath('data.pagination.total', 0);
        $this->getJson('/api/opportunities')->assertOk()->assertJsonPath('data.pagination.total', 4);

        $cyberTraining = JobPost::where('title', 'Cyber training')->firstOrFail();
        $this->postJson('/api/jobs/'.$cyberTraining->post_id.'/apply')->assertCreated();

        $student->update(['target_career_path_id' => CareerPath::where('slug', 'cybersecurity')->value('id')]);
        $this->getJson('/api/opportunities?provider_type=internship_provider&career_path=cybersecurity')
            ->assertOk()->assertJsonPath('data.pagination.total', 2);
        $this->getJson('/api/opportunities?provider_type=course_provider&career_path=cybersecurity')
            ->assertOk()->assertJsonPath('data.pagination.total', 0);
    }

    public function test_internship_provider_can_publish_practical_details_and_recommendations_include_it(): void
    {
        $major = Major::where('code', 'CS')->firstOrFail();
        $path = CareerPath::where('slug', 'mobile')->firstOrFail();
        $student = $this->student();
        $student->update(['major_id' => $major->id, 'target_career_path_id' => $path->id]);
        $company = $this->company('verified');
        Sanctum::actingAs($company, ['role:company']);
        $this->putJson('/api/company/profile', ['provider_type' => 'internship_provider'])->assertOk();
        $this->postJson('/api/company/jobs', [
            'title' => 'Mobile Internship', 'content' => 'Build a mobile app',
            'target_major_codes' => ['CS'], 'target_career_path_slugs' => ['mobile'],
            'cover_image' => $this->cover(), 'technologies' => ['.NET', 'C#', 'C++'],
            'internship_details' => 'Onsite mentoring', 'internship_duration_weeks' => 8,
        ])->assertCreated()->assertJsonPath('data.internship_duration_weeks', 8);
        $this->putJson('/api/company/profile', ['provider_type' => 'course_provider'])
            ->assertUnprocessable()->assertJsonValidationErrors('provider_type');

        Sanctum::actingAs($student, ['role:seeker']);
        $this->getJson('/api/seeker/elective-recommendations')->assertOk()
            ->assertJsonPath('data.internships.0.title', 'Mobile Internship');
    }

    public function test_course_agreement_is_recorded_and_public_profile_excludes_private_details(): void
    {
        $company = $this->company('verified');
        Sanctum::actingAs($company, ['role:company']);
        $this->putJson('/api/company/profile', ['courses_commission_agreed' => true])
            ->assertUnprocessable()->assertJsonValidationErrors('courses_commission_agreed');

        $this->putJson('/api/company/profile', [
            'provider_type' => 'course_provider',
            'industry' => 'Web development',
            'about' => 'Practical courses for students.',
            'location' => 'Amman, Jubaiha',
            'website' => 'https://provider.example.test',
            'culture' => "Commercial registration number: REG-123\nPrivate contact person",
            'master_profile' => [
                'tools' => ['React', 'Laravel'],
                'headquarters_country' => 'Amman',
                'headquarters_city' => 'Jubaiha',
                'work_mode' => 'hybrid',
                'benefits' => ['Beginner', 'Certificate'],
                'username' => 'Private contact person',
            ],
            'courses_commission_agreed' => true,
        ])->assertOk()->assertJsonPath('data.provider_type', 'course_provider');
        $firstAgreement = $company->fresh()->courses_commission_agreed_at;
        $this->assertNotNull($firstAgreement);

        $this->putJson('/api/company/profile', ['about' => 'Updated overview'])->assertOk();
        $this->assertEquals($firstAgreement, $company->fresh()->courses_commission_agreed_at);

        $post = JobPost::create([
            'company_id' => $company->company_id,
            'title' => 'Web course',
            'content' => 'Learn web development',
            'post_type' => 'course',
            'status' => 'active',
        ]);
        $public = $this->getJson('/api/companies/'.$company->company_id)->assertOk()
            ->assertJsonPath('data.overview', 'Updated overview')
            ->assertJsonPath('data.domains.0', 'React')
            ->assertJsonPath('data.governorate', 'Amman')
            ->assertJsonPath('data.mode', 'hybrid');
        $this->assertStringNotContainsString('REG-123', $public->getContent());
        $this->assertStringNotContainsString('Private contact person', $public->getContent());
        $this->assertArrayNotHasKey('courses_commission_agreed_at', $public->json('data'));
        $this->getJson('/api/opportunities?company_id='.$company->company_id)->assertOk()
            ->assertJsonPath('data.pagination.total', 1)
            ->assertJsonPath('data.items.0.id', $post->post_id)
            ->assertJsonPath('data.items.0.company.specialization', 'Web development');

        $company->update(['verification_status' => 'unverified']);
        $this->getJson('/api/companies/'.$company->company_id)->assertNotFound();
        $this->getJson('/api/opportunities?company_id='.$company->company_id)
            ->assertOk()->assertJsonPath('data.pagination.total', 0);
    }

    public function test_student_can_practice_six_internship_questions_without_ai_key(): void
    {
        config()->set('services.groq.key', '');
        $this->seed(PlansSeeder::class);
        $plan = Plan::query()->where('slug', 'student-interview-30-day')->firstOrFail();
        $student = $this->student();
        $student->update([
            'major_id' => Major::where('code', 'CS')->firstOrFail()->id,
            'completed_credit_hours' => 90,
            'completed_course_codes' => ['CS101'],
        ]);
        $company = $this->company('verified');
        $company->update(['provider_type' => 'internship_provider', 'is_active' => true]);
        $post = JobPost::create([
            'company_id' => $company->company_id,
            'title' => 'Mobile Internship',
            'content' => 'Build and test a mobile app',
            'post_type' => 'internship',
            'status' => 'active',
            'is_university_requirement' => true,
            'target_major_codes' => ['CS'],
            'target_career_path_slugs' => ['mobile'],
        ]);
        $secondPost = JobPost::create([
            'company_id' => $company->company_id, 'title' => 'Web Internship',
            'content' => 'Build a website', 'post_type' => 'internship', 'status' => 'active',
        ]);
        $thirdPost = JobPost::create([
            'company_id' => $company->company_id, 'title' => 'Data Internship',
            'content' => 'Analyze data', 'post_type' => 'internship', 'status' => 'active',
        ]);

        Sanctum::actingAs($student, ['role:seeker']);
        $this->getJson('/api/me')->assertOk()->assertJsonPath('data.user.interview_prep.free_uses_remaining', 1);
        $url = '/api/jobs/'.$post->post_id.'/interview-prep';
        $generated = $this->postJson($url.'/generate')->assertOk()
            ->assertJsonPath('data.source', 'fallback')
            ->assertJsonPath('data.free_uses_remaining', 0)
            ->assertJsonCount(6, 'data.questions');
        $this->assertStringContainsString('90', $generated->json('data.questions.4.question.en'));
        $this->assertNotEmpty($generated->json('data.questions.0.sample_answer.ar'));
        $this->assertTrue($student->fresh()->free_interview_used);
        $this->assertSame(1, (int) $student->fresh()->free_ai_uses_remaining);
        $this->postJson('/api/jobs/'.$secondPost->post_id.'/interview-prep/generate')
            ->assertStatus(402)->assertJsonPath('code', 'SUBSCRIPTION_REQUIRED')
            ->assertJsonPath('price_monthly', 5)->assertJsonPath('free_uses_remaining', 0)
            ->assertJsonPath('plan_id', $plan->id);
        $this->postJson($url.'/generate')->assertOk()->assertJsonPath('data.free_uses_remaining', 0);

        $answers = [];
        for ($id = 1; $id <= 6; $id++) {
            $answers[] = ['id' => $id, 'answer' => 'I worked with my classmates on a practical project and reviewed the result.'];
        }
        $this->postJson($url.'/evaluate', ['answers' => $answers])->assertOk()
            ->assertJsonCount(6, 'data.feedback')
            ->assertJsonStructure(['data' => ['readiness_score', 'strengths', 'improvement_tips']]);
        $answers[0]['id'] = 2;
        $this->postJson($url.'/evaluate', ['answers' => $answers])->assertUnprocessable();

        config(['services.stripe.secret' => '', 'services.stripe.key' => '']);
        $paymentId = $this->postJson('/api/payments/checkout', ['plan_id' => $plan->id])
            ->assertCreated()->json('data.payment_id');
        $this->postJson('/api/payments/demo-confirm/'.$paymentId)->assertOk()
            ->assertJsonPath('data.interview_prep.access_active', true);
        $this->assertSame('free', $student->fresh()->plan);
        $this->postJson('/api/jobs/'.$secondPost->post_id.'/interview-prep/generate')->assertOk()->assertJsonCount(6, 'data.questions');
        $this->postJson('/api/jobs/'.$thirdPost->post_id.'/interview-prep/generate')->assertOk()->assertJsonPath('data.access_active', true);
        $this->postJson('/api/payments/checkout', ['plan_id' => $plan->id])->assertStatus(409);

        $student->payments()->whereKey($paymentId)->update(['paid_at' => now()->subDays(31)]);
        $fourthPost = JobPost::create([
            'company_id' => $company->company_id, 'title' => 'QA Internship',
            'content' => 'Test software', 'post_type' => 'internship', 'status' => 'active',
        ]);
        $this->postJson('/api/jobs/'.$fourthPost->post_id.'/interview-prep/generate')
            ->assertStatus(402)->assertJsonPath('code', 'SUBSCRIPTION_REQUIRED');

        $post->update(['status' => 'closed']);
        $this->postJson($url.'/generate')->assertNotFound();
    }

    public function test_legacy_resume_url_migration_preserves_saved_values(): void
    {
        $student = $this->student();
        Schema::table('seeker', function (Blueprint $table): void {
            $table->string('resume url', 100)->nullable();
        });
        DB::table('seeker')->where('seeker_id', $student->seeker_id)->update(['resume url' => 'private/old-resume.pdf']);

        $migration = require database_path('migrations/2026_12_06_000004_remove_empty_legacy_resume_url.php');
        $migration->up();

        $this->assertSame('private/old-resume.pdf', DB::table('seeker')->where('seeker_id', $student->seeker_id)->value('resume url'));
        $this->assertTrue(Schema::hasColumn('seeker', 'resume url'));
        $this->student();
    }

    private function cover(): UploadedFile
    {
        // Real PNG bytes so these tests also run without the GD extension.
        $png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

        return UploadedFile::fake()->createWithContent('cover.png', base64_decode($png));
    }

    public function test_opportunity_media_validation_and_owner_replacement(): void
    {
        $company = $this->company('verified');
        $company->update(['provider_type' => 'internship_provider']);
        Sanctum::actingAs($company, ['role:company']);
        $disk = Storage::disk('public');
        $url = '/api/company/jobs';
        $data = [
            'title' => 'Development', 'content' => 'Practice',
            'target_major_codes' => ['CS'], 'target_career_path_slugs' => ['fullstack'],
        ];
        $this->postJson($url, $data)->assertUnprocessable()->assertJsonValidationErrors(['cover_image', 'technologies']);
        foreach ([[], [' '], [' PHP ', 'php'], [str_repeat('x', 51)], range('a', 'u')] as $invalid) {
            $this->postJson($url, $data + ['technologies' => $invalid, 'cover_image' => $this->cover()])
                ->assertUnprocessable()->assertJsonValidationErrors($invalid && count($invalid) <= 20 ? 'technologies.0' : 'technologies');
        }
        $data['technologies'] = [' .NET ', 'C#', 'C++'];
        $invalidFile = UploadedFile::fake()->createWithContent('fake.png', 'invalid');
        foreach ([$invalidFile, $this->cover()->size(2049)] as $file) {
            $this->postJson($url, $data + ['cover_image' => $file])->assertUnprocessable()->assertJsonValidationErrors('cover_image');
        }
        $this->assertEmpty($disk->allFiles());
        $id = $this->postJson($url, $data + ['cover_image' => $this->cover()])->assertCreated()
            ->assertJsonPath('data.technologies', ['.NET', 'C#', 'C++'])->json('data.id');
        $path = JobPost::findOrFail($id)->cover_image_path;
        $disk->assertExists($path);
        $this->getJson('/api/opportunities')->assertOk()->assertJsonPath('data.items.0.technologies', ['.NET', 'C#', 'C++']);
        $this->getJson('/api/opportunities/'.$id)->assertOk()->assertJsonPath('data.cover_image_url', $disk->url($path))
            ->assertJsonMissingPath('data.cover_image_path');
        $url .= '/'.$id;

        $admin = Admin::create(['username' => 'Admin', 'email' => 'admin@example.test', 'role' => 'admin', 'is_active' => true]);
        Sanctum::actingAs($admin, ['role:admin']);
        $this->getJson('/api/admin/job-posts/'.$id)->assertOk()
            ->assertJsonPath('data.cover_image_url', $disk->url($path))->assertJsonPath('data.technologies', ['.NET', 'C#', 'C++']);
        $this->getJson('/api/admin/users/company/'.$company->company_id)->assertOk()
            ->assertJsonPath('data.job_posts.items.0.cover_image_url', $disk->url($path));

        Sanctum::actingAs($this->company('verified'), ['role:company']);
        $this->patchJson($url, ['cover_image' => $this->cover(), 'technologies' => ['PHP']])->assertNotFound();
        Sanctum::actingAs($company, ['role:company']);
        $this->patchJson($url, ['cover_image' => $this->cover(), 'target_major_codes' => []])->assertUnprocessable();
        $this->assertSame([$path], $disk->allFiles());
        $this->assertSame($path, JobPost::findOrFail($id)->cover_image_path);
        $this->post($url, [
            '_method' => 'PUT', 'cover_image' => $this->cover(), 'technologies' => '["C++","Git"]',
            'required_academic_course_codes' => '[]',
        ], ['Accept' => 'application/json'])->assertOk()->assertJsonPath('data.technologies', ['C++', 'Git'])
            ->assertJsonPath('data.required_academic_course_codes', []);
        $disk->assertMissing($path);
        $newPath = JobPost::findOrFail($id)->cover_image_path;
        $this->assertSame([$newPath], $disk->allFiles());
        $this->patchJson($url, ['title' => 'Updated'])->assertOk()
            ->assertJsonPath('data.technologies', ['C++', 'Git'])->assertJsonPath('data.cover_image_url', $disk->url($newPath));
        $this->patchJson($url, ['technologies' => []])->assertOk()->assertJsonPath('data.technologies', []);
        $this->deleteJson($url)->assertOk();
        $this->assertEmpty($disk->allFiles());
    }

    public function test_old_training_can_be_edited_without_adding_a_cover_or_technologies(): void
    {
        $company = $this->company('verified');
        $company->update(['provider_type' => 'internship_provider']);
        Sanctum::actingAs($company, ['role:company']);
        $post = JobPost::create([
            'company_id' => $company->company_id, 'post_type' => 'internship',
            'content' => 'Original', 'title' => 'Training', 'status' => 'closed',
            'target_major_codes' => ['CS'], 'target_career_path_slugs' => ['fullstack'],
        ]);
        $this->patchJson('/api/company/jobs/'.$post->post_id, ['title' => 'New title'])
            ->assertOk()->assertJsonPath('data.cover_image_url', null)->assertJsonPath('data.technologies', [])
            ->assertJsonPath('data.description', 'Original');
        $this->assertNull($post->fresh()->technologies);
    }

    private function student(): Seeker
    {
        return Seeker::create([
            'first name' => 'Test', 'last name' => 'Student', 'email' => uniqid().'@example.test',
            'hashed password' => '', 'password' => 'SecretPassword1!', 'headline' => '',
            'biography' => '', 'linkedIn url' => '', 'skills' => '[]', 'location' => '', 'major' => '',
        ]);
    }

    private function company(string $status): Company
    {
        return Company::create([
            'company_name' => 'Provider', 'industry' => 'IT', 'description' => '', 'location' => 'Amman',
            'email' => uniqid().'@example.test', 'verification_status' => $status,
        ]);
    }
}
