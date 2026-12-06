<?php

namespace Tests\Feature;

use App\Mail\EmailOtpMail;
use App\Models\Company;
use App\Models\Seeker;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EmailOtpTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config()->set([
            'cache.default' => 'array',
            'services.email_otp.enforce' => true,
            'services.email_otp.enforce_from' => '2000-01-01 00:00:00',
            'mail.default' => 'smtp',
        ]);
        Mail::fake();
    }

    public function test_seeker_and_company_verify_email_without_exposing_the_code(): void
    {
        foreach (['seeker', 'company'] as $role) {
            $account = $this->account($role);
            Sanctum::actingAs($account, ['role:'.$role]);

            $this->getJson('/api/me')->assertOk()->assertJsonPath('data.user.email_verified', false);
            $this->getJson('/api/'.$role.'/profile')->assertForbidden()->assertJsonPath('code', 'EMAIL_NOT_VERIFIED');

            $sent = $this->postJson('/api/auth/email-otp/send', ['locale' => 'ar'])
                ->assertOk()->assertJsonPath('data.cooldown_seconds', 60);
            $this->postJson('/api/auth/email-otp/send')->assertStatus(429);

            $code = null;
            Mail::assertSent(EmailOtpMail::class, function (EmailOtpMail $mail) use ($account, &$code): bool {
                $code = $mail->code;
                return $mail->hasTo($account->email) && $mail->language === 'ar';
            });
            $this->assertIsString($code);
            $this->assertStringNotContainsString($code, $sent->getContent());

            $this->postJson('/api/auth/email-otp/verify', ['code' => $code])
                ->assertOk()->assertJsonPath('data.email_verified', true);
            $this->getJson('/api/me')->assertOk()->assertJsonPath('data.user.email_verified', true);
            $this->getJson('/api/'.$role.'/profile')->assertOk();
        }
    }

    public function test_wrong_codes_expire_after_five_attempts_and_log_mailer_never_sends(): void
    {
        $account = $this->account('seeker');
        Sanctum::actingAs($account, ['role:seeker']);

        config()->set('mail.default', 'log');
        $this->postJson('/api/auth/email-otp/send')->assertStatus(503)->assertJsonPath('code', 'MAIL_NOT_CONFIGURED');
        Mail::assertNothingSent();

        config()->set('mail.default', 'smtp');
        $this->postJson('/api/auth/email-otp/send')->assertOk();
        $code = null;
        Mail::assertSent(EmailOtpMail::class, function (EmailOtpMail $mail) use (&$code): bool {
            $code = $mail->code;
            return true;
        });
        $wrong = str_repeat($code[0] === '0' ? '1' : '0', 6);
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/api/auth/email-otp/verify', ['code' => $wrong])->assertUnprocessable();
        }
        $this->postJson('/api/auth/email-otp/verify', ['code' => $code])->assertUnprocessable();
        $this->getJson('/api/me')->assertOk()->assertJsonPath('data.user.email_verified', false);
    }

    public function test_changing_email_requires_a_new_code_and_expired_code_is_rejected(): void
    {
        $account = $this->account('company');
        Sanctum::actingAs($account, ['role:company']);
        $this->postJson('/api/auth/email-otp/send')->assertOk();
        $firstCode = null;
        Mail::assertSent(EmailOtpMail::class, function (EmailOtpMail $mail) use (&$firstCode): bool {
            $firstCode = $mail->code;
            return true;
        });
        $this->postJson('/api/auth/email-otp/verify', ['code' => $firstCode])->assertOk();

        $this->putJson('/api/me/account', ['name' => 'Example Co', 'email' => 'new-company@example.test'])
            ->assertOk()->assertJsonPath('data.user.email_verified', false);
        $this->getJson('/api/company/profile')->assertForbidden();
        $this->postJson('/api/auth/email-otp/verify', ['code' => $firstCode])->assertUnprocessable();
        $this->postJson('/api/auth/email-otp/send')->assertOk();
        $secondCode = null;
        Mail::assertSent(EmailOtpMail::class, function (EmailOtpMail $mail) use (&$secondCode): bool {
            if ($mail->hasTo('new-company@example.test')) {
                $secondCode = $mail->code;
            }
            return true;
        });
        $this->assertIsString($secondCode);
        $this->travel(11)->minutes();
        $this->postJson('/api/auth/email-otp/verify', ['code' => $secondCode])->assertUnprocessable();
        $this->getJson('/api/me')->assertOk()->assertJsonPath('data.user.email_verified', false);
    }

    private function account(string $role): Seeker|Company
    {
        if ($role === 'company') {
            return Company::query()->create([
                'company_name' => 'Example Co', 'industry' => 'Education', 'description' => '',
                'location' => 'Amman', 'email' => 'company@example.test', 'password' => 'StrongPass1!',
            ]);
        }

        return Seeker::query()->create([
            'first name' => 'Test', 'last name' => 'Seeker', 'email' => 'seeker@example.test',
            'hashed password' => '', 'password' => 'StrongPass1!', 'headline' => '',
            'biography' => '', 'resume url' => '', 'linkedIn url' => '', 'skills' => '[]',
            'location' => '', 'major' => '',
        ]);
    }
}
