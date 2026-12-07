<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MajorCourse extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'major_id', 'course_id', 'type', 'prerequisites',
        'min_credit_hours', 'career_paths',
    ];

    protected function casts(): array
    {
        return [
            'prerequisites' => 'array',
            'min_credit_hours' => 'integer',
            'career_paths' => 'array',
        ];
    }

    public function major(): BelongsTo
    {
        return $this->belongsTo(Major::class);
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }
}
