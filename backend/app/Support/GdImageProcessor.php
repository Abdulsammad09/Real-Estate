<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class GdImageProcessor
{
    public function assertReady(): void
    {
        if (! function_exists('imagewebp')) {
            throw new RuntimeException('PHP GD with WebP support is required. Enable the GD extension and confirm imagewebp() exists.');
        }
    }

    public function detectMime(string $path): ?string
    {
        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($path);

        return is_string($mime) ? $mime : null;
    }

    /**
     * @return array{path: string, medium_path: string, thumb_path: string}
     */
    public function storePropertyImage(UploadedFile $file, int $tenantId, int $propertyId): array
    {
        $this->assertReady();

        $realPath = $file->getRealPath();
        if ($realPath === false) {
            throw ValidationException::withMessages([
                'image' => ['The uploaded file could not be read.'],
            ]);
        }

        $mime = $this->detectMime($realPath);
        $allowed = config('media.allowed_mimes', []);
        if (! in_array($mime, $allowed, true)) {
            throw ValidationException::withMessages([
                'image' => ['Upload a JPEG, PNG, or WebP image.'],
            ]);
        }

        $source = $this->createFromFile($realPath, $mime);
        $source = $this->applyOrientation($source, $realPath, $mime);

        $basename = Str::lower(Str::random(40));
        $directory = "tenants/{$tenantId}/properties/{$propertyId}";
        $disk = Storage::disk((string) config('media.disk'));

        $original = $this->encode($source, (int) config('media.sizes.original'));
        $medium = $this->encode($source, (int) config('media.sizes.medium'));
        $thumb = $this->encode($source, (int) config('media.sizes.thumb'));
        imagedestroy($source);

        $paths = [
            'path' => "{$directory}/{$basename}.webp",
            'medium_path' => "{$directory}/{$basename}-medium.webp",
            'thumb_path' => "{$directory}/{$basename}-thumb.webp",
        ];

        $disk->put($paths['path'], $original);
        $disk->put($paths['medium_path'], $medium);
        $disk->put($paths['thumb_path'], $thumb);

        return $paths;
    }

    public function deletePaths(?string ...$paths): void
    {
        $disk = Storage::disk((string) config('media.disk'));

        foreach ($paths as $path) {
            if (is_string($path) && $path !== '') {
                $disk->delete($path);
            }
        }
    }

    public function url(?string $path): ?string
    {
        if (! is_string($path) || $path === '') {
            return null;
        }

        return Storage::disk((string) config('media.disk'))->url($path);
    }

    private function createFromFile(string $path, string $mime): \GdImage
    {
        $image = match ($mime) {
            'image/jpeg' => @imagecreatefromjpeg($path),
            'image/png' => @imagecreatefrompng($path),
            'image/webp' => @imagecreatefromwebp($path),
            default => false,
        };

        if (! $image instanceof \GdImage) {
            throw ValidationException::withMessages([
                'image' => ['The image could not be processed.'],
            ]);
        }

        imagepalettetotruecolor($image);
        imagealphablending($image, true);
        imagesavealpha($image, true);

        return $image;
    }

    private function applyOrientation(\GdImage $image, string $path, string $mime): \GdImage
    {
        if ($mime !== 'image/jpeg' || ! function_exists('exif_read_data')) {
            return $image;
        }

        $exif = @exif_read_data($path);
        $orientation = (int) ($exif['Orientation'] ?? 1);

        $rotated = match ($orientation) {
            3 => imagerotate($image, 180, 0),
            6 => imagerotate($image, -90, 0),
            8 => imagerotate($image, 90, 0),
            default => $image,
        };

        if ($rotated instanceof \GdImage && $rotated !== $image) {
            imagedestroy($image);

            return $rotated;
        }

        return $image;
    }

    private function encode(\GdImage $source, int $maxWidth): string
    {
        $width = imagesx($source);
        $height = imagesy($source);
        $targetWidth = $width > $maxWidth ? $maxWidth : $width;
        $targetHeight = (int) max(1, round($height * ($targetWidth / max(1, $width))));

        $canvas = imagecreatetruecolor($targetWidth, $targetHeight);
        imagealphablending($canvas, false);
        imagesavealpha($canvas, true);
        $transparent = imagecolorallocatealpha($canvas, 0, 0, 0, 127);
        imagefilledrectangle($canvas, 0, 0, $targetWidth, $targetHeight, $transparent);
        imagecopyresampled($canvas, $source, 0, 0, 0, 0, $targetWidth, $targetHeight, $width, $height);

        ob_start();
        imagewebp($canvas, null, (int) config('media.webp_quality', 82));
        $binary = (string) ob_get_clean();
        imagedestroy($canvas);

        if ($binary === '') {
            throw new RuntimeException('The image could not be encoded as WebP.');
        }

        return $binary;
    }
}
