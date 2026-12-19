<?php

namespace App\Support;

class Typography
{
    public static function keys(): array
    {
        return array_keys(config('typography.fonts', []));
    }

    public static function heading(?array $settings): string
    {
        return self::normalize($settings['heading_font'] ?? null, (string) config('typography.default_heading'));
    }

    public static function body(?array $settings): string
    {
        return self::normalize($settings['body_font'] ?? null, (string) config('typography.default_body'));
    }

    public static function family(string $key): string
    {
        return (string) (config("typography.fonts.{$key}.family") ?? 'sans-serif');
    }

    public static function google(string $key): ?string
    {
        $value = config("typography.fonts.{$key}.google");

        return is_string($value) ? $value : null;
    }

    public static function catalog(): array
    {
        return collect(config('typography.fonts', []))
            ->map(fn (array $font, string $key) => [
                'key' => $key,
                'label' => $font['label'],
                'family' => $font['family'],
            ])
            ->values()
            ->all();
    }

    private static function normalize(mixed $value, string $fallback): string
    {
        return is_string($value) && in_array($value, self::keys(), true) ? $value : $fallback;
    }
}
