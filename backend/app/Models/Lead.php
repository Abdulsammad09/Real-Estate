<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Lead extends Model
{
    use BelongsToTenant;

    public const SOURCE_INQUIRY_FORM = 'inquiry_form';

    public const SOURCE_CONTACT_PAGE = 'contact_page';

    public const SOURCE_CALCULATOR_WIDGET = 'calculator_widget';

    public const SOURCES = [
        self::SOURCE_INQUIRY_FORM,
        self::SOURCE_CONTACT_PAGE,
        self::SOURCE_CALCULATOR_WIDGET,
    ];

    public const STATUS_NEW = 'new';

    public const STATUS_CONTACTED = 'contacted';

    public const STATUS_INTERESTED = 'interested';

    public const STATUS_VISIT_SCHEDULED = 'visit_scheduled';

    public const STATUS_CLOSED_WON = 'closed_won';

    public const STATUS_CLOSED_LOST = 'closed_lost';

    public const STATUSES = [
        self::STATUS_NEW,
        self::STATUS_CONTACTED,
        self::STATUS_INTERESTED,
        self::STATUS_VISIT_SCHEDULED,
        self::STATUS_CLOSED_WON,
        self::STATUS_CLOSED_LOST,
    ];

    protected $fillable = [
        'tenant_id',
        'property_id',
        'agent_id',
        'name',
        'phone',
        'email',
        'message',
        'source',
        'status',
        'ip',
        'user_agent',
    ];

    public function property(): BelongsTo
    {
        return $this->belongsTo(Property::class);
    }

    public function agent(): BelongsTo
    {
        return $this->belongsTo(User::class, 'agent_id');
    }

    public function notes(): HasMany
    {
        return $this->hasMany(LeadNote::class)->latest('id');
    }
}
