<?php

namespace App\Services;

use App\Models\Property;
use App\Models\Tenant;
use App\Models\User;
use App\Models\ViewingRequest;
use App\Support\PakistaniPhone;
use App\Support\TenantContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;

class ViewingRequestService
{
    public function __construct(
        private TenantContext $tenantContext,
        private AgencyNoticeService $notices,
    ) {}

    public function relations(): array
    {
        return ['property', 'agent'];
    }

    public function submit(Request $request, array $data): ?ViewingRequest
    {
        $tenant = $this->activeTenant();
        $this->assertRateLimit($request);

        if (filled($data['website'] ?? null)) {
            RateLimiter::hit($this->rateKey($request), 600);

            return null;
        }

        $property = $this->publishedProperty((int) $data['property_id']);
        $phone = PakistaniPhone::normalize($data['phone'], 'phone');

        $viewing = new ViewingRequest([
            'property_id' => $property->id,
            'agent_id' => $this->assigneeId($tenant, $property),
            'name' => $data['name'],
            'phone' => $phone,
            'email' => $data['email'] ?? null,
            'preferred_at' => $data['preferred_at'],
            'message' => $data['message'] ?? null,
            'status' => ViewingRequest::STATUS_PENDING,
            'ip' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);
        $viewing->tenant_id = $tenant->id;
        $viewing->save();

        RateLimiter::hit($this->rateKey($request), 600);
        $this->notices->viewing($tenant, $viewing->name, $viewing->phone);

        return $viewing->fresh($this->relations());
    }

    public function queryFor(User $user, Request $request): Builder
    {
        return ViewingRequest::query()
            ->with($this->relations())
            ->when($user->isAgent(), fn (Builder $builder) => $builder->where('agent_id', $user->id))
            ->when($request->filled('status'), fn (Builder $builder) => $builder->where('status', $request->string('status')))
            ->when($request->filled('search'), function (Builder $builder) use ($request) {
                $search = $request->string('search')->toString();
                $builder->where(function (Builder $inner) use ($search) {
                    $inner->where('name', 'like', '%'.$search.'%')
                        ->orWhere('phone', 'like', '%'.$search.'%')
                        ->orWhere('email', 'like', '%'.$search.'%');
                });
            })
            ->latest('id');
    }

    public function updateStatus(ViewingRequest $viewing, array $data): ViewingRequest
    {
        $status = $data['status'];
        $scheduledAt = $data['scheduled_at'] ?? null;

        if ($status === ViewingRequest::STATUS_CONFIRMED && ! $scheduledAt) {
            $scheduledAt = $viewing->preferred_at;
        }

        if ($status === ViewingRequest::STATUS_DECLINED) {
            $scheduledAt = null;
        }

        $viewing->update([
            'status' => $status,
            'scheduled_at' => $scheduledAt,
            'agency_note' => $data['agency_note'] ?? $viewing->agency_note,
        ]);

        return $viewing->fresh($this->relations());
    }

    private function activeTenant(): Tenant
    {
        $tenant = $this->tenantContext->get();

        if (! $tenant || $tenant->status !== Tenant::STATUS_ACTIVE) {
            throw ValidationException::withMessages([
                'tenant' => ['This website is not accepting viewing requests yet.'],
            ]);
        }

        return $tenant;
    }

    private function publishedProperty(int $propertyId): Property
    {
        $property = Property::query()->find($propertyId);

        if (! $property) {
            throw ValidationException::withMessages([
                'property_id' => ['The selected property was not found.'],
            ]);
        }

        if ($property->status !== Property::STATUS_PUBLISHED) {
            throw ValidationException::withMessages([
                'property_id' => ['Viewing requests are not available for this listing.'],
            ]);
        }

        return $property;
    }

    private function assigneeId(Tenant $tenant, Property $property): ?int
    {
        if ($property->agent_id) {
            return (int) $property->agent_id;
        }

        $owner = User::query()
            ->where('tenant_id', $tenant->id)
            ->where('role', User::ROLE_AGENCY_OWNER)
            ->where('status', User::STATUS_ACTIVE)
            ->orderBy('id')
            ->first();

        return $owner?->id;
    }

    private function assertRateLimit(Request $request): void
    {
        if (RateLimiter::tooManyAttempts($this->rateKey($request), 8)) {
            throw ValidationException::withMessages([
                'phone' => ['Please wait before sending another viewing request.'],
            ]);
        }
    }

    private function rateKey(Request $request): string
    {
        return 'viewing-request:'.$this->tenantContext->id().':'.$request->ip();
    }
}
