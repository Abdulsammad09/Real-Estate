<?php

namespace App\Jobs;

use App\Models\PropertyImage;
use App\Models\Tenant;
use App\Support\GdImageProcessor;
use App\Support\TenantContext;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class ProcessPropertyImageJob implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public int $imageId,
        public string $temporaryPath,
        public string $originalName,
        public string $mimeType,
    ) {}

    public function handle(GdImageProcessor $processor, TenantContext $tenantContext): void
    {
        $image = PropertyImage::query()->withoutTenant()->find($this->imageId);
        if (! $image) {
            Storage::disk('local')->delete($this->temporaryPath);

            return;
        }

        $tenant = Tenant::query()->find($image->tenant_id);
        $tenantContext->set($tenant);

        $absolute = Storage::disk('local')->path($this->temporaryPath);
        $file = new UploadedFile($absolute, $this->originalName, $this->mimeType, null, true);

        try {
            $paths = $processor->storePropertyImage($file, $image->tenant_id, $image->property_id);
            $image->forceFill($paths)->save();
        } finally {
            Storage::disk('local')->delete($this->temporaryPath);
        }
    }
}
