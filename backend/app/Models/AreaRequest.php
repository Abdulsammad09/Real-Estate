<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AreaRequest extends Model
{
    use BelongsToTenant;

    protected $fillable = [
        'tenant_id',
        'city_id',
        'name',
        'status',
        'review_note',
        'reviewed_by',
    ];

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }
}
