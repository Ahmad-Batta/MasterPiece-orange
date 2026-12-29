<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Seeker;
use App\Services\GoogleOAuthExchange;
use App\Services\GoogleOAuthState;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\RedirectResponse;
use Laravel\Sanctum\PersonalAccessToken;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\GoogleProvider;
use Laravel\Socialite\Two\User as SocialiteUser;
use Mockery;
use Tests\TestCase;

class GoogleOAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_google_redirect_uses_encrypted_role_state_and_defaults_to_seeker(): void
    {
        $states = [];
        $provider = Mockery::mock(GoogleProvider::class);
        $provider->shouldReceive('stateless')->twice()->andReturnSelf();
        $provider->shouldReceive('with')->twice()->with(Mockery::on(function (array $parameters) use (&$states): bool {
            $states[] = $parameters['state'] ?? '';

            return isset($parameters['state']);
        }))->andReturnSelf();
        $provider->shouldReceive('redirect')->twice()
            ->andReturn(new RedirectResponse('https://accounts.google.com/o/oauth2/auth'), new RedirectResponse('https://accounts.google.com/o/oauth2/auth'));
        Socialite::shouldReceive('driver')->twice()->with('google')->andReturn($provider);

        $this->get('/api/auth/google/redirect')->assertRedirect('https://accounts.google.com/o/oauth2/auth');
        $this->get('/api/auth/google/redirect?role=company')->assertRedirect('https://accounts.google.com/o/oauth2/auth');

        $stateService = app(GoogleOAuthState::class);
        $this->assertSame('seeker', $stateService->resolve($states[0]));
        $this->assertSame('company', $stateService->resolve($states[1]));
    }

    public function test_google_callback_logs_in_an_existing_account_with_its_database_role(): void
    {
        $category = Category::query()->create(['category_name' => 'IT']);
        $seeker = $this->makeSeeker($category, 'existing@example.com');
        $this->mockGoogleUser(SocialiteUser::fake([
            'id' => 'google-existing-user',
            'name' => 'Existing Candidate',
            'email' => 'existing@example.com',
            'user' => ['verified_email' => true],
        ]));
        $state = app(GoogleOAuthState::class)->issue('company');

        $response = $this->getJson('/api/auth/google/callback?state='.urlencode($state));

        $response->assertOk()
            ->assertJsonPath('status', 'success')
            ->assertJsonPath('data.role', 'seeker')
            ->assertJsonPath('data.user.id', $seeker->seeker_id)
            ->assertJsonPath('data.user.email', 'existing@example.com');
        $this->assertSame(['role:seeker'], PersonalAccessToken::findToken($response->json('data.token'))->abilities);
    }

    public function test_browser_callback_issues_only_a_temporary_code_until_successful_exchange(): void
    {
        config(['services.frontend_url' => 'http://localhost:5173']);
        $this->mockGoogleUser(SocialiteUser::fake([
            'id' => 'google-new-user',
            'name' => 'New Google Seeker',
            'email' => 'new-google@example.com',
            'user' => ['verified_email' => true],
        ]));
        $state = app(GoogleOAuthState::class)->issue('seeker');

        $response = $this->get('/api/auth/google/callback?state='.urlencode($state));
        $response->assertRedirect();
        $location = $response->headers->get('Location');
        $this->assertNull(parse_url($location, PHP_URL_QUERY));
        $this->assertStringStartsWith('http://localhost:5173/auth/callback#code=', $location);
        $this->assertStringNotContainsString('token=', $location);
        $this->assertDatabaseCount('personal_access_tokens', 0);

        parse_str(parse_url($location, PHP_URL_FRAGMENT), $fragment);
        $this->assertSame(['code'], array_keys($fragment));
        $this->assertSame(64, strlen($fragment['code']));
        $session = $this->postJson('/api/auth/google/exchange', $fragment);
        $session->assertOk()->assertJsonPath('data.role', 'seeker');
        $this->assertTrue($session->headers->hasCacheControlDirective('no-store'));
        $seeker = Seeker::query()->where('email', 'new-google@example.com')->firstOrFail();
        $this->assertSame('New', $seeker->{'first name'});
        $this->assertSame('Google Seeker', $seeker->{'last name'});
        $this->assertStringStartsWith('$2y$', $seeker->password);
        $this->assertSame($seeker->getKey(), PersonalAccessToken::findToken($session->json('data.token'))->tokenable_id);
    }

    public function test_expired_google_code_does_not_create_a_session(): void
    {
        $student = $this->googleStudent();
        $code = app(GoogleOAuthExchange::class)->issue('seeker', $student->getKey());
        $this->travel(61)->seconds();

        $this->postJson('/api/auth/google/exchange', ['code' => $code])->assertUnauthorized();
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_only_one_request_can_exchange_a_code_and_the_browser_cannot_choose_the_role(): void
    {
        $student = $this->googleStudent();
        $code = app(GoogleOAuthExchange::class)->issue('seeker', $student->getKey());

        $this->postJson('/api/auth/google/exchange', ['code' => $code, 'role' => 'admin'])
            ->assertOk()->assertJsonPath('data.role', 'seeker');
        $this->postJson('/api/auth/google/exchange', ['code' => $code])->assertUnauthorized();
        $this->assertDatabaseCount('personal_access_tokens', 1);
    }

    public function test_invalid_google_codes_and_accounts_suspended_after_the_callback_are_rejected(): void
    {
        $this->postJson('/api/auth/google/exchange', [])->assertUnprocessable();
        $this->postJson('/api/auth/google/exchange', ['code' => 'invalid'])->assertUnprocessable();
        $this->postJson('/api/auth/google/exchange', ['code' => str_repeat('a', 64)])->assertUnauthorized();

        $student = $this->googleStudent();
        $code = app(GoogleOAuthExchange::class)->issue('seeker', $student->getKey());
        $student->update(['is_active' => false]);
        $this->postJson('/api/auth/google/exchange', ['code' => $code])->assertForbidden();
        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    private function googleStudent(): Seeker
    {
        $category = Category::query()->create(['category_name' => 'IT']);

        return $this->makeSeeker($category, 'oauth-regression@example.test');
    }

    public function test_google_company_state_creates_a_company_account(): void
    {
        $this->mockGoogleUser(SocialiteUser::fake([
            'id' => 'google-company-user',
            'name' => 'Google Company',
            'email' => 'google-company@example.com',
            'user' => ['verified_email' => true],
        ]));
        $state = app(GoogleOAuthState::class)->issue('company');

        $this->getJson('/api/auth/google/callback?state='.urlencode($state))
            ->assertOk()->assertJsonPath('data.role', 'company');

        $this->assertDatabaseHas('companies', [
            'email' => 'google-company@example.com',
            'company_name' => 'Google Company',
            'verification_status' => 'unverified',
        ]);
    }

    public function test_frontend_origin_is_allowed_by_cors(): void
    {
        $response = $this->call('OPTIONS', '/api/jobs', [], [], [], [
            'HTTP_ORIGIN' => 'http://localhost:5173',
            'HTTP_ACCESS_CONTROL_REQUEST_METHOD' => 'GET',
        ]);

        $response->assertNoContent()->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173');
    }

    private function mockGoogleUser(SocialiteUser $user): void
    {
        $provider = Mockery::mock(GoogleProvider::class);
        $provider->shouldReceive('stateless')->once()->andReturnSelf();
        $provider->shouldReceive('user')->once()->andReturn($user);
        Socialite::shouldReceive('driver')->once()->with('google')->andReturn($provider);
    }

    private function makeSeeker(Category $category, string $email): Seeker
    {
        return Seeker::query()->create([
            'first name' => 'Existing',
            'last name' => 'Candidate',
            'email' => $email,
            'hashed password' => '',
            'password' => 'secret-password',
            'headline' => '',
            'biography' => '',
            'resume url' => '',
            'linkedIn url' => '',
            'skills' => '[]',
            'location' => '',
            'major' => '',
            'category_id' => $category->category_id,
        ]);
    }
}
