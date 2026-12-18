<?php

namespace App\Support;

use Illuminate\Validation\ValidationException;

class PakistaniPhone
{
    public static function normalize(?string $phone, string $field = 'phone'): ?string
    {
        if ($phone === null || trim($phone) === '') {
            return null;
        }

        $digits = preg_replace('/\D+/', '', $phone) ?? '';

        if (str_starts_with($digits, '92') && strlen($digits) === 12) {
            $digits = substr($digits, 2);
        } elseif (str_starts_with($digits, '0') && strlen($digits) === 11) {
            $digits = substr($digits, 1);
        }

        if (! preg_match('/^3\d{9}$/', $digits)) {
            throw ValidationException::withMessages([
                $field => ['Enter a Pakistani mobile number such as 03001234567 or +923001234567.'],
            ]);
        }

        return '+92'.$digits;
    }
}
