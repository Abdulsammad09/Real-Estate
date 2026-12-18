<?php

namespace App\Services;

use App\Jobs\ProcessPropertyImageJob;
use App\Models\Property;
use App\Models\PropertyImage;
use App\Support\GdImageProcessor;
use App\Support\TenantCache;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PropertyImageService
{
    public function __construct(
        private PlanLimitService $planLimits,
        private GdImageProcessor $processor,
    ) {}

    public function store(Property $property, UploadedFile $file): PropertyImage
    {
        $this->processor->assertReady();
        $this->assertWithinLimit($property);

        $mime = $this->processor->detectMime((string) $file->getRealPath());
        if (! in_array($mime, config('media.allowed_mimes', []), true)) {
            throw ValidationException::withMessages([
                'image' => ['Upload a JPEG, PNG, or WebP image.'],
            ]);
        }

        $temporaryPath = $file->storeAs(
            'tmp/property-images',
            Str::lower(Str::random(40)).'.'.$file->getClientOriginalExtension(),
            'local',
        );

        $image = DB::transaction(function () use ($property, $temporaryPath) {
            $this->assertWithinLimit($property);

            $nextOrder = (int) $property->images()->max('sort_order') + 1;
            $isCover = $property->images()->count() === 0;

            return PropertyImage::query()->create([
                'tenant_id' => $property->tenant_id,
                'property_id' => $property->id,
                'path' => $temporaryPath,
                'thumb_path' => null,
                'medium_path' => null,
                'sort_order' => $nextOrder,
                'is_cover' => $isCover,
            ]);
        });

        ProcessPropertyImageJob::dispatch(
            $image->id,
            $temporaryPath,
            $file->getClientOriginalName() ?: 'upload.jpg',
            $mime ?? 'image/jpeg',
        );

        TenantCache::bump($property->tenant_id);

        return $image->fresh();
    }

    public function reorder(Property $property, array $ids): void
    {
        $existing = $property->images()->pluck('id')->map(fn ($id) => (int) $id)->sort()->values();
        $incoming = collect($ids)->map(fn ($id) => (int) $id)->unique()->values();

        if ($existing->count() !== $incoming->count() || $existing->diff($incoming->sort()->values())->isNotEmpty()) {
            throw ValidationException::withMessages([
                'ids' => ['Provide every image id for this property, in the new order.'],
            ]);
        }

        DB::transaction(function () use ($property, $ids) {
            foreach (array_values($ids) as $index => $id) {
                PropertyImage::query()
                    ->where('property_id', $property->id)
                    ->where('id', $id)
                    ->update(['sort_order' => $index + 1]);
            }
        });

        TenantCache::bump($property->tenant_id);
    }

    public function setCover(Property $property, PropertyImage $image): PropertyImage
    {
        $this->assertBelongsToProperty($property, $image);

        DB::transaction(function () use ($property, $image) {
            $property->images()->update(['is_cover' => false]);
            $image->refresh();
            $image->is_cover = true;
            $image->save();
        });

        TenantCache::bump($property->tenant_id);

        return $image->fresh();
    }

    public function delete(Property $property, PropertyImage $image): void
    {
        $this->assertBelongsToProperty($property, $image);

        $this->processor->deletePaths($image->path, $image->thumb_path, $image->medium_path);
        if (str_starts_with((string) $image->path, 'tmp/')) {
            Storage::disk('local')->delete($image->path);
        }

        $wasCover = $image->is_cover;
        $image->delete();

        if ($wasCover) {
            $next = $property->images()->orderBy('sort_order')->first();
            if ($next) {
                $next->is_cover = true;
                $next->save();
            }
        }

        TenantCache::bump($property->tenant_id);
    }

    private function assertWithinLimit(Property $property): void
    {
        $limit = $this->planLimits->maxImagesPerListing();
        if ($property->images()->count() >= $limit) {
            throw ValidationException::withMessages([
                'image' => ["Your plan allows only {$limit} images per listing. Please upgrade your plan."],
            ]);
        }
    }

    private function assertBelongsToProperty(Property $property, PropertyImage $image): void
    {
        if ((int) $image->property_id !== (int) $property->id || (int) $image->tenant_id !== (int) $property->tenant_id) {
            abort(404, 'Image not found.');
        }
    }
}
