<?php

namespace Tests\Support;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;

class IsolationRecord extends Model
{
    use BelongsToTenant;

    protected $table = 'isolation_records';

    protected $fillable = [
        'tenant_id',
        'label',
    ];
}
