<?php

namespace App\Models;

use App\Models\Concerns\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Property extends Model
{
    use BelongsToTenant, SoftDeletes;

    public const STATUS_DRAFT = 'draft';

    public const STATUS_PUBLISHED = 'published';

    public const STATUS_SOLD = 'sold';

    public const STATUS_RENTED = 'rented';

    public const STATUS_ARCHIVED = 'archived';

    public const COUNTED_STATUSES = [
        self::STATUS_PUBLISHED,
        self::STATUS_SOLD,
        self::STATUS_RENTED,
    ];

    protected $fillable = [
        'tenant_id',
        'reference_code',
        'title',
        'slug',
        'description',
        'purpose',
        'property_type_id',
        'city_id',
        'area_id',
        'address',
        'latitude',
        'longitude',
        'price',
        'price_negotiable',
        'area_value',
        'area_unit',
        'area_sqft',
        'bedrooms',
        'bathrooms',
        'floors',
        'year_built',
        'furnished',
        'possession',
        'status',
        'is_featured',
        'agent_id',
        'views_count',
        'video_url',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'integer',
            'price_negotiable' => 'boolean',
            'area_value' => 'float',
            'area_sqft' => 'float',
            'is_featured' => 'boolean',
            'views_count' => 'integer',
            'published_at' => 'datetime',
            'latitude' => 'float',
            'longitude' => 'float',
        ];
    }

    public function propertyType(): BelongsTo
    {
        return $this->belongsTo(PropertyType::class);
    }

    public function city(): BelongsTo
    {
        return $this->belongsTo(City::class);
    }

    public function area(): BelongsTo
    {
        return $this->belongsTo(Area::class);
    }

    public function agent(): BelongsTo
    {
        return $this->belongsTo(User::class, 'agent_id');
    }

    public function amenities(): BelongsToMany
    {
        return $this->belongsToMany(Amenity::class, 'property_amenities')
            ->withPivot('tenant_id')
            ->withTimestamps();
    }

    public function images(): HasMany
    {
        return $this->hasMany(PropertyImage::class)->orderBy('sort_order');
    }

    public function countsTowardPlan(): bool
    {
        return in_array($this->status, self::COUNTED_STATUSES, true);
    }
}
