<?php

namespace App\Services;

use App\Models\Property;
use App\Models\PropertyReview;
use App\Support\PakistaniPhone;
use App\Support\TenantContext;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;

class PropertyReviewService
{
    public function __construct(private TenantContext $tenantContext) {}

    public function submit(Request $request, string $slug, array $data): ?PropertyReview
    {
        $tenant = $this->tenantContext->get();
        abort_if($tenant === null, 404, 'Website not found');

        $key = 'review:'.$tenant->id.':'.$request->ip();
        if (RateLimiter::tooManyAttempts($key, 5)) {
            abort(429, 'Please wait before sending another review.');
        }

        if (filled($data['website'] ?? null)) {
            RateLimiter::hit($key, 600);

            return null;
        }

        $property = Property::query()
            ->where('slug', $slug)
            ->whereIn('status', [Property::STATUS_PUBLISHED, Property::STATUS_SOLD, Property::STATUS_RENTED])
            ->first();
        abort_if($property === null, 404, 'Property not found');

        $review = new PropertyReview([
            'property_id' => $property->id,
            'name' => $data['name'],
            'phone' => isset($data['phone']) ? PakistaniPhone::normalize($data['phone'], 'phone') : null,
            'rating' => $data['rating'],
            'body' => $data['body'],
            'status' => PropertyReview::STATUS_PENDING,
        ]);
        $review->tenant_id = $tenant->id;
        $review->save();
        RateLimiter::hit($key, 600);

        return $review;
    }
}
