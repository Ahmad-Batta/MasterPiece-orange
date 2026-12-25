<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Company;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CompanyProfileUploadsTest extends TestCase
{
    use RefreshDatabase;

    public function test_logo_replacement_updates_profile_and_session_urls(): void
    {
        $disk = Storage::fake('public');
        $company = $this->company();
        Sanctum::actingAs($company, ['role:company']);

        $first = $this->post('/api/company/logo', ['image' => $this->image()], ['Accept' => 'application/json'])
            ->assertOk()->json('data.image_url');
        $previousPath = $disk->allFiles()[0];
        $upload = $this->post('/api/company/logo', ['image' => $this->image()], ['Accept' => 'application/json'])
            ->assertOk();
        $url = $upload->json('data.image_url');

        $this->assertNotSame($first, $url);
        $disk->assertMissing($previousPath);
        $this->assertCount(1, $disk->allFiles());
        $upload->assertJsonPath('data.logo_url', $url);
        $this->getJson('/api/company/profile')->assertJsonPath('data.image_url', $url)->assertJsonPath('data.logo_url', $url);
        Sanctum::actingAs($company->fresh(), ['role:company']);
        $this->getJson('/api/me')->assertJsonPath('data.user.image_url', $url)->assertJsonPath('data.user.logo_url', $url);
    }

    public function test_old_local_logo_urls_use_the_configured_public_disk_url(): void
    {
        config()->set('filesystems.disks.public.url', 'http://localhost:8000/storage');
        $company = $this->company();
        $company->update([
            'logo_url' => 'http://localhost/storage/company-logos/'.$company->getKey().'/old-logo.jpg',
        ]);
        Sanctum::actingAs($company->fresh(), ['role:company']);

        $expected = 'http://localhost:8000/storage/company-logos/'.$company->getKey().'/old-logo.jpg';
        $this->getJson('/api/company/profile')
            ->assertOk()
            ->assertJsonPath('data.image_url', $expected)
            ->assertJsonPath('data.logo_url', $expected);
        $this->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('data.user.image_url', $expected);
    }

    public function test_verification_document_is_private_and_can_be_reviewed_then_replaced_after_rejection(): void
    {
        $disk = Storage::fake('local');
        $company = $this->company();
        $admin = Admin::query()->create(['username' => 'Reviewer', 'email' => 'reviewer@example.test', 'role' => 'admin', 'password' => 'secret-password']);
        Sanctum::actingAs($company, ['role:company']);
        $upload = fn () => $this->post('/api/company/verification-document', [
            'document' => UploadedFile::fake()->createWithContent('register.pdf', "%PDF-1.4\n%%EOF"),
        ], ['Accept' => 'application/json']);
        $upload()->assertOk()->assertJsonPath('data.verification_status', 'pending')
            ->assertJsonPath('data.has_verification_document', true)->assertJsonMissingPath('data.verification_document_path');
        $this->assertSame(1, $admin->notifications()->where('type', 'verification_requested')->count());
        $previous = $company->fresh()->verification_document_path;
        $disk->assertExists($previous);

        $download = '/api/admin/companies/'.$company->getKey().'/verification-document';
        $decision = '/api/admin/companies/'.$company->getKey().'/verify';
        $this->getJson($download)->assertForbidden();

        Sanctum::actingAs($admin, ['role:admin']);
        $this->getJson('/api/admin/verifications')->assertJsonPath('data.items.0.has_verification_document', true);
        $this->getJson('/api/admin/users?role=company')->assertJsonPath('data.items.0.company_profile.has_verification_document', true);
        $this->get($download)->assertOk()->assertDownload('verification-document.pdf');
        $this->patchJson($decision, ['verification_status' => 'unverified'])->assertOk();

        Sanctum::actingAs($company, ['role:company']);
        $upload()->assertOk()->assertJsonPath('data.verification_status', 'pending');
        $this->assertSame(2, $admin->notifications()->where('type', 'verification_requested')->count());
        $disk->assertMissing($previous);
        $currentPath = $company->fresh()->verification_document_path;
        $disk->assertExists($currentPath);

        Sanctum::actingAs($admin, ['role:admin']);
        $this->patchJson($decision, ['verification_status' => 'verified'])->assertOk()->assertJsonPath('data.verification_status', 'verified');
        $disk->delete($currentPath);
        $this->getJson($download)->assertNotFound();
    }

    public function test_uploads_reject_wrong_types_and_oversized_files(): void
    {
        Sanctum::actingAs($this->company(), ['role:company']);
        $headers = ['Accept' => 'application/json'];
        $text = UploadedFile::fake()->createWithContent('invalid.txt', 'plain text');
        $this->post('/api/company/logo', ['image' => new UploadedFile($text->getPathname(), 'invalid.png', null, null, true)], $headers)
            ->assertUnprocessable()->assertJsonValidationErrors('image');
        $this->post('/api/company/logo', ['image' => $this->image()->size(2049)], $headers)
            ->assertUnprocessable()->assertJsonValidationErrors('image');
        $this->post('/api/company/verification-document', ['document' => new UploadedFile($text->getPathname(), 'invalid.pdf', null, null, true)], $headers)
            ->assertUnprocessable()->assertJsonValidationErrors('document');
        $this->post('/api/company/verification-document', [
            'document' => UploadedFile::fake()->createWithContent('large.pdf', "%PDF-1.4\n%%EOF")->size(5121),
        ], $headers)->assertUnprocessable()->assertJsonValidationErrors('document');
    }

    private function image(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent('logo.png', base64_decode(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAOAGVn0AAAAASUVORK5CYII=',
        ));
    }

    private function company(): Company
    {
        return Company::query()->create([
            'company_name' => 'Upload Test Company', 'industry' => 'Engineering', 'description' => 'Design systems',
            'location' => 'Amman', 'email' => 'uploads@example.test',
        ]);
    }
}
