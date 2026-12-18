<?php

namespace App\Support;

use InvalidArgumentException;

class AreaConverter
{
    public static function toSqft(float|int|string $value, string $unit): float
    {
        $value = (float) $value;
        $marla = (float) config('saas.marla_sqft');
        $kanalMarla = (int) config('saas.kanal_marla');
        $sqyd = (int) config('saas.sqyd_sqft');

        return match ($unit) {
            'sqft' => round($value, 2),
            'sqyd' => round($value * $sqyd, 2),
            'marla' => round($value * $marla, 2),
            'kanal' => round($value * $kanalMarla * $marla, 2),
            default => throw new InvalidArgumentException('Unsupported area unit.'),
        };
    }
}
