<?php

namespace App\Support;

class YoutubeUrl
{
    public static function isValid(mixed $url): bool
    {
        if (! is_string($url) || $url === '') {
            return false;
        }

        $parts = parse_url($url);
        if (! is_array($parts) || empty($parts['host']) || empty($parts['scheme'])) {
            return false;
        }

        if (! in_array(strtolower($parts['scheme']), ['http', 'https'], true)) {
            return false;
        }

        $host = strtolower($parts['host']);
        $host = preg_replace('/^www\./', '', $host) ?? $host;
        $path = $parts['path'] ?? '';
        parse_str($parts['query'] ?? '', $query);

        if (in_array($host, ['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com'], true)) {
            if (isset($query['v']) && self::isVideoId((string) $query['v'])) {
                return true;
            }

            return (bool) preg_match('#^/(embed|shorts|live|v)/([A-Za-z0-9_-]{11})/?$#', $path);
        }

        if ($host === 'youtu.be') {
            $id = trim($path, '/');

            return self::isVideoId(explode('/', $id)[0] ?? '');
        }

        return false;
    }

    private static function isVideoId(string $id): bool
    {
        return (bool) preg_match('/^[A-Za-z0-9_-]{11}$/', $id);
    }
}
