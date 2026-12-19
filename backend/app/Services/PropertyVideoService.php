<?php

namespace App\Services;

use App\Models\Property;
use App\Support\GdImageProcessor;
use App\Support\TenantCache;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PropertyVideoService
{
    public function __construct(private GdImageProcessor $processor) {}

    public function store(Property $property, UploadedFile $file): Property
    {
        $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: '');
        $mime = $this->processor->detectMime((string) $file->getRealPath()) ?? $file->getMimeType();
        $allowedMimes = config('media.video_mimes', []);
        $allowedExtensions = config('media.video_extensions', []);

        if (! in_array($extension, $allowedExtensions, true) || ! in_array($mime, $allowedMimes, true)) {
            throw ValidationException::withMessages([
                'video' => ['Upload an MP4 or WebM video.'],
            ]);
        }

        $path = sprintf(
            'tenants/%d/properties/%d/%s.%s',
            $property->tenant_id,
            $property->id,
            Str::lower(Str::random(40)),
            $extension,
        );

        Storage::disk((string) config('media.disk'))->put($path, file_get_contents($file->getRealPath()));
        $this->deletePath($property->video_path);

        $property->video_path = $path;
        $property->save();
        TenantCache::bump($property->tenant_id);

        return $property->fresh();
    }

    public function delete(Property $property): void
    {
        $this->deletePath($property->video_path);
        $property->video_path = null;
        $property->save();
        TenantCache::bump($property->tenant_id);
    }

    private function deletePath(?string $path): void
    {
        if (is_string($path) && $path !== '') {
            Storage::disk((string) config('media.disk'))->delete($path);
        }
    }
}
