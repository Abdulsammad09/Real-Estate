<?php

namespace Database\Factories;

use App\Models\Tenant;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Tenant>
 */
class TenantFactory extends Factory
{
    protected $model = Tenant::class;

    public function definition(): array
    {
        $slug = Str::lower(Str::random(8));

        return [
            'name' => fake()->company(),
            'slug' => $slug,
            'subdomain' => $slug,
            'custom_domain' => null,
            'status' => Tenant::STATUS_ACTIVE,
            'primary_color' => '#0F6E6B',
            'secondary_color' => '#0E2A47',
            'settings' => [],
        ];
    }

    public function pending(): static
    {
        return $this->state(fn () => ['status' => Tenant::STATUS_PENDING]);
    }

    public function expired(): static
    {
        return $this->state(fn () => ['status' => Tenant::STATUS_EXPIRED]);
    }
}
