<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PropertyCounter extends Model
{
    public $timestamps = false;

    protected $primaryKey = 'tenant_id';

    public $incrementing = false;

    protected $fillable = ['tenant_id', 'next_number'];
}
