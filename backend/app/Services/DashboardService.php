<?php

namespace App\Services;

use App\Models\Lead;
use App\Models\Property;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;

class DashboardService
{
    public function __construct(private PlanLimitService $planLimits) {}

    public function stats(User $user): array
    {
        $now = now('Asia/Karachi');
        $todayStart = $now->copy()->startOfDay()->utc();
        $weekStart = $now->copy()->subDays(6)->startOfDay()->utc();
        $monthStart = $now->copy()->subDays(29)->startOfDay()->utc();
        $usage = $this->planLimits->usage();

        return [
            'listings' => $this->listingCounts($user),
            'new_leads' => $this->leadQuery($user)->where('status', Lead::STATUS_NEW)->count(),
            'leads' => [
                'today' => $this->leadQuery($user)->where('created_at', '>=', $todayStart)->count(),
                'last_7_days' => $this->leadQuery($user)->where('created_at', '>=', $weekStart)->count(),
                'last_30_days' => $this->leadQuery($user)->where('created_at', '>=', $monthStart)->count(),
                'by_status' => $this->countsBy($this->leadQuery($user), 'status', Lead::STATUSES),
                'by_source' => $this->countsBy($this->leadQuery($user), 'source', Lead::SOURCES),
            ],
            'plan_usage' => $usage,
            'subscription_ends_at' => $usage['subscription_ends_at'],
        ];
    }

    private function listingCounts(User $user): array
    {
        $statuses = [
            Property::STATUS_DRAFT,
            Property::STATUS_PUBLISHED,
            Property::STATUS_SOLD,
            Property::STATUS_RENTED,
            Property::STATUS_ARCHIVED,
        ];

        $counts = $this->countsBy($this->propertyQuery($user), 'status', $statuses);

        return [
            'total' => array_sum($counts),
            ...$counts,
        ];
    }

    private function propertyQuery(User $user): Builder
    {
        return Property::query()
            ->where('tenant_id', $user->tenant_id)
            ->when($user->isAgent(), fn (Builder $query) => $query->where('agent_id', $user->id));
    }

    private function leadQuery(User $user): Builder
    {
        return Lead::query()
            ->where('tenant_id', $user->tenant_id)
            ->when($user->isAgent(), fn (Builder $query) => $query->where('agent_id', $user->id));
    }

    /**
     * @param  list<string>  $keys
     * @return array<string, int>
     */
    private function countsBy(Builder $query, string $column, array $keys): array
    {
        $counts = (clone $query)
            ->selectRaw($column.', count(*) as aggregate')
            ->groupBy($column)
            ->pluck('aggregate', $column);

        $result = [];

        foreach ($keys as $key) {
            $result[$key] = (int) ($counts[$key] ?? 0);
        }

        return $result;
    }
}
