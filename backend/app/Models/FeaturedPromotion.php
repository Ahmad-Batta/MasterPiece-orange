<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FeaturedPromotion extends Model
{
    protected $fillable = [
        'company_id', 'post_ids', 'amount', 'currency', 'stripe_session_id', 'status', 'paid_at',
    ];

    protected function casts(): array
    {
        return ['post_ids' => 'array', 'amount' => 'decimal:3', 'paid_at' => 'datetime'];
    }
}
