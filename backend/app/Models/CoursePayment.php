<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CoursePayment extends Model
{
    protected $fillable = [
        'seeker_id', 'job_post_id', 'company_id', 'gross_amount', 'platform_share',
        'company_share', 'currency', 'stripe_session_id', 'checkout_url',
        'status', 'application_id', 'paid_at',
    ];

    protected $hidden = ['checkout_url'];

    protected function casts(): array
    {
        return [
            'gross_amount' => 'decimal:3',
            'platform_share' => 'decimal:3',
            'company_share' => 'decimal:3',
            'paid_at' => 'datetime',
        ];
    }
}
