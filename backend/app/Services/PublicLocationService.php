<?php

namespace App\Services;

use App\Models\Area;
use App\Models\City;
use App\Models\Property;
use App\Support\Slug;

class PublicLocationService
{
    public function __construct(private PublicSiteService $site) {}

    /**
     * @return array{data: list<array<string, mixed>>}
     */
    public function index(): array
    {
        $this->site->assertListingsVisible();

        return ['data' => $this->citiesWithListings()];
    }

    /**
     * @return array{data: array<string, mixed>}
     */
    public function city(string $citySlug): array
    {
        $this->site->assertListingsVisible();

        $city = $this->findCity($citySlug);
        abort_if($city === null, 404, 'City not found');

        return ['data' => $this->cityPayload($city, $this->listingCounts())];
    }

    /**
     * @return array{data: array<string, mixed>}
     */
    public function area(string $citySlug, string $areaSlug): array
    {
        $this->site->assertListingsVisible();

        $city = $this->findCity($citySlug);
        abort_if($city === null, 404, 'City not found');

        $area = Area::query()
            ->where('city_id', $city->id)
            ->where('slug', Slug::make($areaSlug))
            ->where('is_active', true)
            ->first();

        abort_if($area === null, 404, 'Area not found');

        $counts = $this->listingCounts();

        return [
            'data' => [
                'city' => [
                    'id' => $city->id,
                    'name' => $city->name,
                    'slug' => $city->slug,
                ],
                'area' => [
                    'id' => $area->id,
                    'name' => $area->name,
                    'slug' => $area->slug,
                    'listings_count' => (int) ($counts['areas'][$area->id] ?? 0),
                ],
            ],
        ];
    }

    /**
     * @return list<array{path: string, lastmod: mixed}>
     */
    public function sitemapPaths(): array
    {
        $rows = Property::query()
            ->where('status', Property::STATUS_PUBLISHED)
            ->whereNotNull('city_id')
            ->selectRaw('city_id, area_id, MAX(updated_at) as lastmod')
            ->groupBy('city_id', 'area_id')
            ->get();

        if ($rows->isEmpty()) {
            return [];
        }

        $cities = City::query()
            ->whereIn('id', $rows->pluck('city_id')->filter()->unique())
            ->where('is_active', true)
            ->get()
            ->keyBy('id');

        $areas = Area::query()
            ->whereIn('id', $rows->pluck('area_id')->filter()->unique())
            ->where('is_active', true)
            ->get()
            ->keyBy('id');

        $paths = [
            ['path' => '/cities', 'lastmod' => $rows->max('lastmod')],
        ];

        foreach ($rows->groupBy('city_id') as $cityId => $cityRows) {
            $city = $cities[$cityId] ?? null;
            if ($city === null) {
                continue;
            }

            $paths[] = [
                'path' => '/city/'.$city->slug,
                'lastmod' => $cityRows->max('lastmod'),
            ];

            foreach ($cityRows as $row) {
                $area = $row->area_id ? ($areas[$row->area_id] ?? null) : null;
                if ($area === null) {
                    continue;
                }

                $paths[] = [
                    'path' => '/city/'.$city->slug.'/'.$area->slug,
                    'lastmod' => $row->lastmod,
                ];
            }
        }

        return $paths;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function citiesWithListings(): array
    {
        $counts = $this->listingCounts();
        if ($counts['cities'] === []) {
            return [];
        }

        return City::query()
            ->whereIn('id', array_keys($counts['cities']))
            ->where('is_active', true)
            ->orderBy('name')
            ->get()
            ->map(fn (City $city) => $this->cityPayload($city, $counts))
            ->values()
            ->all();
    }

    /**
     * @param  array{cities: array<int, int>, areas: array<int, int>}  $counts
     * @return array<string, mixed>
     */
    private function cityPayload(City $city, array $counts): array
    {
        $areas = Area::query()
            ->where('city_id', $city->id)
            ->where('is_active', true)
            ->whereIn('id', array_keys($counts['areas']))
            ->orderBy('name')
            ->get()
            ->map(fn (Area $area) => [
                'id' => $area->id,
                'name' => $area->name,
                'slug' => $area->slug,
                'listings_count' => (int) ($counts['areas'][$area->id] ?? 0),
            ])
            ->values()
            ->all();

        return [
            'id' => $city->id,
            'name' => $city->name,
            'slug' => $city->slug,
            'listings_count' => (int) ($counts['cities'][$city->id] ?? 0),
            'areas' => $areas,
        ];
    }

    private function findCity(string $citySlug): ?City
    {
        return City::query()
            ->where('slug', Slug::make($citySlug))
            ->where('is_active', true)
            ->first();
    }

    /**
     * @return array{cities: array<int, int>, areas: array<int, int>}
     */
    private function listingCounts(): array
    {
        $rows = Property::query()
            ->where('status', Property::STATUS_PUBLISHED)
            ->selectRaw('city_id, area_id, COUNT(*) as listings_count')
            ->groupBy('city_id', 'area_id')
            ->get();

        $cities = [];
        $areas = [];

        foreach ($rows as $row) {
            $count = (int) $row->listings_count;
            if ($row->city_id) {
                $cities[(int) $row->city_id] = ($cities[(int) $row->city_id] ?? 0) + $count;
            }
            if ($row->area_id) {
                $areas[(int) $row->area_id] = ($areas[(int) $row->area_id] ?? 0) + $count;
            }
        }

        return ['cities' => $cities, 'areas' => $areas];
    }
}
