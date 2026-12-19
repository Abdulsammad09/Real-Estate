<?php

namespace Database\Seeders;

use App\Models\Tenant;
use App\Services\CmsPageService;
use Illuminate\Database\Seeder;

class CmsPageSeeder extends Seeder
{
    public function run(): void
    {
        $pages = app(CmsPageService::class);

        Tenant::query()->each(function (Tenant $tenant) use ($pages): void {
            $pages->seedDefaults($tenant);
        });
    }
}
