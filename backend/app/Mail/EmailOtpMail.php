<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;

class EmailOtpMail extends Mailable
{
    public function __construct(public readonly string $code, public readonly string $language) {}

    public function build(): self
    {
        return $this->subject($this->language === 'ar' ? 'رمز تأكيد البريد | CareerHub' : 'Verify your email | CareerHub')
            ->view('emails.email-otp');
    }
}
