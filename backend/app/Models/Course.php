<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Course extends Model
{
    public $timestamps = false;

    protected $fillable = ['code', 'name_ar', 'name_en'];

    public function majorCourses(): HasMany
    {
        return $this->hasMany(MajorCourse::class);
    }
}
