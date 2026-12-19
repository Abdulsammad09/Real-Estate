<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Tenant;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class DomainAskController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $domain = strtolower(trim((string) $request->query('domain', '')));
        $domain = preg_replace('/:\d+$/', '', $domain) ?? $domain;

        $allowed = $domain !== '' && Tenant::query()
            ->where('custom_domain', $domain)
            ->whereIn('custom_domain_status', ['verified', 'live'])
            ->exists();

        return response($allowed ? 'ok' : 'denied', $allowed ? 200 : 403);
    }
}
