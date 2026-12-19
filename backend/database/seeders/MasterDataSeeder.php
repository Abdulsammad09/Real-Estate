<?php

namespace Database\Seeders;

use App\Models\Amenity;
use App\Models\Area;
use App\Models\City;
use App\Models\PropertyType;
use App\Support\Slug;
use Illuminate\Database\Seeder;

class MasterDataSeeder extends Seeder
{
    public function run(): void
    {
        $types = [
            ['House', 'residential'],
            ['Flat', 'residential'],
            ['Upper Portion', 'residential'],
            ['Farm House', 'residential'],
            ['Plot', 'plot'],
            ['Land', 'plot'],
            ['Commercial Plot', 'plot'],
            ['Shop', 'commercial'],
            ['Office', 'commercial'],
            ['Building', 'commercial'],
        ];

        foreach ($types as $index => [$name, $category]) {
            PropertyType::query()->updateOrCreate(
                ['slug' => Slug::make($name)],
                ['name' => $name, 'category' => $category, 'is_active' => true, 'sort_order' => $index + 1]
            );
        }

        $amenities = [
            ['Parking', 'main'],
            ['Electricity Backup', 'main'],
            ['Water Supply', 'main'],
            ['Gas', 'main'],
            ['Servant Quarter', 'facilities'],
            ['Lawn', 'facilities'],
            ['Security', 'facilities'],
            ['Mosque Nearby', 'nearby'],
            ['School Nearby', 'nearby'],
            ['Market Nearby', 'nearby'],
        ];

        foreach ($amenities as [$name, $group]) {
            Amenity::query()->updateOrCreate(
                ['slug' => Slug::make($name)],
                ['name' => $name, 'group' => $group, 'is_active' => true]
            );
        }

        $cities = [
            'Lahore' => ['Punjab', ['DHA Phase 6', 'Bahria Town', 'Gulberg', 'Johar Town']],
            'Karachi' => ['Sindh', ['DHA Phase 8', 'Clifton', 'Bahria Town Karachi']],
            'Islamabad' => ['Islamabad', ['F-7', 'F-10', 'Bahria Town Islamabad']],
            'Rawalpindi' => ['Punjab', ['Bahria Town Rawalpindi', 'Satellite Town']],
            'Faisalabad' => ['Punjab', ['D Ground', 'Madina Town']],
            'Multan' => ['Punjab', ['Cantt', 'Bosan Road']],
            'Peshawar' => ['Khyber Pakhtunkhwa', ['Hayatabad', 'University Town']],
        ];

        foreach ($cities as $cityName => [$province, $areas]) {
            $city = City::query()->updateOrCreate(
                ['slug' => Slug::make($cityName)],
                ['name' => $cityName, 'province' => $province, 'is_active' => true]
            );

            foreach ($areas as $areaName) {
                Area::query()->updateOrCreate(
                    ['city_id' => $city->id, 'slug' => Slug::make($areaName)],
                    ['name' => $areaName, 'is_active' => true]
                );
            }
        }
    }
}
