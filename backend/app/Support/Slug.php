<?php

namespace App\Support;

use Illuminate\Support\Str;

class Slug
{
    public static function make(string $value): string
    {
        return Str::slug($value);
    }
}
