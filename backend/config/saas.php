<?php

return [
    'base_domain' => env('SAAS_BASE_DOMAIN', 'localhost'),
    'admin_host' => env('SAAS_ADMIN_HOST', 'admin.localhost'),
    'marketing_host' => env('SAAS_MARKETING_HOST', 'localhost'),
    'api_host' => env('SAAS_API_HOST', '127.0.0.1'),
    'frontend_port' => env('SAAS_FRONTEND_PORT', '3000'),

    // Canal marla is 272.25. Default stays 225 until the figure is confirmed.
    'marla_sqft' => (float) env('SAAS_MARLA_SQFT', 225),
    'kanal_marla' => 20,
    'sqyd_sqft' => 9,

    'reserved_subdomains' => [
        'www', 'admin', 'api', 'app', 'mail', 'panel', 'staging', 'demo',
        'cdn', 'static', 'assets', 'support', 'billing', 'docs', 'help',
        'status', 'preview', 'dashboard', 'saas', 'ftp', 'smtp', 'webmail',
        'blog', 'ns1',
    ],

    'reserved_cms_slugs' => [
        'buy', 'rent', 'properties', 'property', 'panel', 'admin',
        'contact', 'plots', 'saved', 'saved-search', 'cities', 'city', 'blog', 'embed', 'sitemap.xml', 'robots.txt',
    ],
];
