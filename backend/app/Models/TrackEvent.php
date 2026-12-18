<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TrackEvent extends Model
{
    use BelongsToTenant;

    public const TYPE_WHATSAPP_CLICK = 'whatsapp_click';

    public const TYPE_CALL_CLICK = 'call_click';

    public const TYPES = [
        self::TYPE_WHATSAPP_CLICK,
        self::TYPE_CALL_CLICK,
    ];

    protected $fillable = [
        'tenant_id',
        'property_id',
        'type',
        'ip',
        'user_agent',
    ];

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }
}
