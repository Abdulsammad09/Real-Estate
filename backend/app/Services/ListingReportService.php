<?php

namespace App\Services;

use App\Models\Lead;
use App\Models\Property;
use App\Models\TrackEvent;
use App\Models\User;
use Illuminate\Support\Collection;

class ListingReportService
{
    public function forUser(User $user): array
    {
        $properties = Property::query()
            ->with('agent')
            ->when($user->isAgent(), fn ($query) => $query->where('agent_id', $user->id))
            ->orderBy('title')
            ->get(['id', 'title', 'reference_code', 'agent_id', 'views_count', 'status']);

        $propertyIds = $properties->pluck('id');

        $clicks = TrackEvent::query()
            ->whereIn('property_id', $propertyIds)
            ->selectRaw('property_id, type, count(*) as total')
            ->groupBy('property_id', 'type')
            ->get()
            ->groupBy('property_id');

        $inquiries = Lead::query()
            ->whereIn('property_id', $propertyIds)
            ->selectRaw('property_id, count(*) as total')
            ->groupBy('property_id')
            ->pluck('total', 'property_id');

        $listings = $properties->map(function (Property $property) use ($clicks, $inquiries) {
            $propertyClicks = $clicks->get($property->id, collect());

            return [
                'id' => $property->id,
                'title' => $property->title,
                'reference_code' => $property->reference_code,
                'status' => $property->status,
                'agent' => $property->agent ? [
                    'id' => $property->agent->id,
                    'name' => $property->agent->name,
                ] : null,
                'views' => (int) $property->views_count,
                'call_clicks' => $this->clickTotal($propertyClicks, TrackEvent::TYPE_CALL_CLICK),
                'whatsapp_clicks' => $this->clickTotal($propertyClicks, TrackEvent::TYPE_WHATSAPP_CLICK),
                'inquiries' => (int) ($inquiries[$property->id] ?? 0),
            ];
        })->values();

        $agents = $listings
            ->groupBy(fn (array $row) => $row['agent']['id'] ?? 0)
            ->map(function (Collection $rows) {
                $agent = $rows->first()['agent'];

                return [
                    'id' => $agent['id'] ?? null,
                    'name' => $agent['name'] ?? 'Unassigned',
                    'listings' => $rows->count(),
                    'views' => $rows->sum('views'),
                    'call_clicks' => $rows->sum('call_clicks'),
                    'whatsapp_clicks' => $rows->sum('whatsapp_clicks'),
                    'inquiries' => $rows->sum('inquiries'),
                ];
            })
            ->values();

        return [
            'totals' => [
                'listings' => $listings->count(),
                'views' => $listings->sum('views'),
                'call_clicks' => $listings->sum('call_clicks'),
                'whatsapp_clicks' => $listings->sum('whatsapp_clicks'),
                'inquiries' => $listings->sum('inquiries'),
            ],
            'listings' => $listings,
            'agents' => $agents,
        ];
    }

    private function clickTotal(Collection $rows, string $type): int
    {
        return (int) ($rows->firstWhere('type', $type)->total ?? 0);
    }
}
