<?php

namespace App\Support;

class PropertyDocuments
{
    public const KEYS = [
        'allotment',
        'transfer',
        'registry',
        'possession_letter',
        'noc',
    ];

    /**
     * @param  array<string, mixed>|null  $documents
     * @return array<string, bool>
     */
    public static function normalize(?array $documents): array
    {
        $clean = [];
        foreach (self::KEYS as $key) {
            $clean[$key] = (bool) ($documents[$key] ?? false);
        }

        return $clean;
    }
}
