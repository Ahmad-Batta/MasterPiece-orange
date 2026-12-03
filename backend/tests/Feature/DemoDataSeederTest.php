<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Application;
use App\Models\Company;
use App\Models\MatchingJob;
use App\Models\Notification;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Seeker;
use Database\Seeders\DemoDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Smalot\PdfParser\Parser;
use Tests\TestCase;

class DemoDataSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_demo_seed_is_repeatable_and_preserves_an_existing_admin(): void
    {
        Storage::fake('local');
        Storage::fake('public');
        $admin = Admin::query()->create(['username' => 'Existing owner', 'email' => 'admin@careerhub.com', 'role' => 'admin', 'password' => 'OriginalPassword123!']);
        $originalPassword = $admin->password;

        $this->seed(DemoDataSeeder::class);
        $firstCounts = [
            Company::query()->count(), Seeker::query()->count(), Application::query()->count(),
            MatchingJob::query()->count(), Payment::query()->count(), Notification::query()->count(),
        ];

        $this->assertSame([4, 5, 10, 10, 4, 30], $firstCounts);
        $this->assertSame('pending', Company::query()->where('email', 'company.medical.demo@careerhub.test')->value('verification_status'));
        $this->assertNotNull(Company::query()->where('email', 'company.medical.demo@careerhub.test')->value('verification_document_path'));
        foreach (Company::query()->get() as $company) {
            $this->assertTrue($company->hasVerificationDocument());
            $this->assertStringStartsWith('company-verification/'.$company->company_id.'/', $company->verification_document_path);
            $pdf = Storage::disk('local')->get($company->verification_document_path);
            $this->assertStringStartsWith('%PDF-', $pdf);
            $text = (new Parser)->parseContent($pdf)->getText();
            foreach ([
                'Company Name', $company->company_name, 'Email', $company->email,
                'Specialization', $company->industry, 'City', $company->location,
                'Verification Status', ucfirst($company->verification_status),
                'Reference ID', 'CH-DEMO-'.str_pad((string) $company->company_id, 6, '0', STR_PAD_LEFT),
                'Demo Notice', 'seeded demo document for review testing only',
            ] as $expected) {
                $this->assertStringContainsString($expected, $text);
            }
        }
        $this->assertTrue(Storage::disk('local')->exists(Seeker::query()->where('email', 'seeker.tech.demo@careerhub.test')->value('cv_path')));
        $this->assertSame(2, Payment::query()->where('gateway', 'demo')->where('status', 'paid')->count());
        $plan = Plan::query()->where('slug', 'seeker-pro')->firstOrFail();
        $plan->update(['price' => 12.50]);

        $this->seed(DemoDataSeeder::class);
        $this->assertSame($firstCounts, [
            Company::query()->count(), Seeker::query()->count(), Application::query()->count(),
            MatchingJob::query()->count(), Payment::query()->count(), Notification::query()->count(),
        ]);
        $this->assertSame($originalPassword, $admin->fresh()->password);
        $this->assertSame('12.50', $plan->fresh()->price);

        Sanctum::actingAs($admin, ['role:admin']);
        foreach (Company::query()->get() as $company) {
            $this->get('/api/admin/companies/'.$company->company_id.'/verification-document')
                ->assertOk()->assertDownload('verification-document.pdf');
        }
        $this->getJson('/api/admin/users?role=company')->assertOk()
            ->assertJsonPath('data.items.0.company_profile.has_verification_document', true);

        $missing = Company::query()->where('email', 'company.medical.demo@careerhub.test')->firstOrFail();
        Storage::disk('local')->delete($missing->verification_document_path);
        $this->getJson('/api/admin/users?role=company&search=Demo Olive Medical')->assertOk()
            ->assertJsonPath('data.items.0.company_profile.has_verification_document', false);
        $this->get('/api/admin/companies/'.$missing->company_id.'/verification-document')->assertNotFound();
    }
}
