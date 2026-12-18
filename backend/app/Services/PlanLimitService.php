<?php

namespace App\Services;

use App\Models\Plan;
use App\Models\Property;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use App\Support\TenantContext;

class PlanLimitService
{
    public function __construct(private TenantContext $tenantContext) {}

    public function canAddListing(?Tenant $tenant = null): bool
    {
        $plan = $this->plan($tenant);

        if (! $plan) {
            return false;
        }

        return $this->listingCount($tenant) < $plan->max_listings;
    }

    public function canAddAgent(?Tenant $tenant = null): bool
    {
        $plan = $this->plan($tenant);

        if (! $plan) {
            return false;
        }

        return $this->agentCount($tenant) < $plan->max_agents;
    }

    public function maxImagesPerListing(?Tenant $tenant = null): int
    {
        return $this->plan($tenant)?->max_images_per_listing ?? 0;
    }

    public function customDomainAllowed(?Tenant $tenant = null): bool
    {
        return (bool) $this->plan($tenant)?->custom_domain_allowed;
    }

    public function usage(?Tenant $tenant = null): array
    {
        $tenant ??= $this->tenantContext->get();
        $plan = $this->plan($tenant);
        $subscription = $tenant?->currentSubscription();

        return [
            'plan' => $plan?->name,
            'listings_used' => $this->listingCount($tenant),
            'listings_limit' => $plan?->max_listings ?? 0,
            'agents_used' => $this->agentCount($tenant),
            'agents_limit' => $plan?->max_agents ?? 0,
            'max_images_per_listing' => $plan?->max_images_per_listing ?? 0,
            'custom_domain_allowed' => (bool) $plan?->custom_domain_allowed,
            'subscription_ends_at' => $subscription?->ends_at,
            'tenant_status' => $tenant?->status,
        ];
    }

    public function listingLimitMessage(?Tenant $tenant = null): string
    {
        $limit = $this->plan($tenant)?->max_listings ?? 0;

        return "Your plan allows only {$limit} active listings. Please upgrade your plan.";
    }

    public function agentLimitMessage(?Tenant $tenant = null): string
    {
        $limit = $this->plan($tenant)?->max_agents ?? 0;
        $noun = $limit === 1 ? 'agent' : 'agents';

        return "Your plan allows only {$limit} {$noun}. Please upgrade your plan.";
    }

    private function plan(?Tenant $tenant): ?Plan
    {
        $tenant ??= $this->tenantContext->get();

        return $tenant?->currentSubscription()?->plan;
    }

    private function listingCount(?Tenant $tenant): int
    {
        if (! $tenant) {
            return 0;
        }

        return Property::query()
            ->where('tenant_id', $tenant->id)
            ->whereIn('status', Property::COUNTED_STATUSES)
            ->count();
    }

    private function agentCount(?Tenant $tenant): int
    {
        if (! $tenant) {
            return 0;
        }

        return User::query()
            ->where('tenant_id', $tenant->id)
            ->where('role', User::ROLE_AGENT)
            ->whereIn('status', [User::STATUS_ACTIVE, User::STATUS_INVITED])
            ->count();
    }
}
