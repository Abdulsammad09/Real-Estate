<?php

namespace App\Observers;

use App\Models\Tenant;
use App\Services\CmsPageService;

class TenantObserver
{
    public function created(Tenant $tenant): void
    {
        app(CmsPageService::class)->seedDefaults($tenant);
    }
}
