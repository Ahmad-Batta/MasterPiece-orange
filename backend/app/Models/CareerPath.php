<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CareerPath extends Model
{
    public $timestamps = false;

    protected $fillable = ['slug', 'name_ar', 'name_en'];

    public function students(): HasMany
    {
        return $this->hasMany(Seeker::class, 'target_career_path_id', 'id');
    }
}
