<?php

namespace App\Rules;

use App\Support\YoutubeUrl as YoutubeUrlSupport;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class YoutubeUrl implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if ($value === null || $value === '') {
            return;
        }

        if (! YoutubeUrlSupport::isValid($value)) {
            $fail('Enter a valid YouTube URL.');
        }
    }
}
