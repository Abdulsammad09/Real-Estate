<?php

return [
    // Named filesystem disk. Swap MEDIA_DISK to s3 later without changing callers.
    'disk' => env('MEDIA_DISK', 'media'),

    'max_upload_kb' => (int) env('MEDIA_MAX_UPLOAD_KB', 5120),

    'webp_quality' => (int) env('MEDIA_WEBP_QUALITY', 82),

    'sizes' => [
        'original' => 1920,
        'medium' => 1280,
        'thumb' => 400,
    ],

    'allowed_mimes' => [
        'image/jpeg',
        'image/png',
        'image/webp',
    ],

    'video_max_upload_kb' => (int) env('MEDIA_VIDEO_MAX_UPLOAD_KB', 51200),

    'video_mimes' => [
        'video/mp4',
        'video/webm',
    ],

    'video_extensions' => [
        'mp4',
        'webm',
    ],
];
