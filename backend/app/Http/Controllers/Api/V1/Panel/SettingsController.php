<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Panel\RequestCustomDomainRequest;
use App\Http\Requests\Panel\UpdateSettingsRequest;
use App\Http\Requests\Panel\UpdateSubdomainRequest;
use App\Models\Tenant;
use App\Services\CustomDomainLaunchService;
use App\Services\PlanLimitService;
use App\Models\PropertyType;
use App\Support\CanonicalUrl;
use App\Support\PakistaniPhone;
use App\Support\TenantCache;
use App\Support\TenantContext;
use App\Support\Typography;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class SettingsController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private TenantContext $tenantContext,
        private PlanLimitService $planLimits,
        private CustomDomainLaunchService $domainLaunch,
        private CanonicalUrl $canonicalUrl,
    ) {}

    public function show(): JsonResponse
    {
        $tenant = $this->tenant();
        $this->authorize('view', $tenant);

        return response()->json(['data' => $this->payload($tenant)]);
    }

    public function update(UpdateSettingsRequest $request): JsonResponse
    {
        $tenant = $this->tenant();
        $this->authorize('update', $tenant);
        $data = $request->validated();
        $settings = $tenant->settings ?? [];
        $settings['about_text'] = $data['about_text'] ?? ($settings['about_text'] ?? null);
        $settings['facebook'] = $data['facebook'] ?? ($settings['facebook'] ?? null);
        $settings['instagram'] = $data['instagram'] ?? ($settings['instagram'] ?? null);
        if (array_key_exists('heading_font', $data)) {
            $settings['heading_font'] = $data['heading_font'] ?: Typography::heading($settings);
        }
        if (array_key_exists('body_font', $data)) {
            $settings['body_font'] = $data['body_font'] ?: Typography::body($settings);
        }
        if ($request->exists('sms_alerts_enabled')) {
            $settings['sms_alerts_enabled'] = $request->boolean('sms_alerts_enabled');
        }
        if ($request->exists('whatsapp_lead_notice')) {
            $settings['whatsapp_lead_notice'] = $request->boolean('whatsapp_lead_notice');
        }
        if ($request->exists('google_analytics_id')) {
            $settings['google_analytics_id'] = $data['google_analytics_id'] ?: null;
        }
        if ($request->exists('google_site_verification')) {
            $settings['google_site_verification'] = $data['google_site_verification'] ?: null;
        }
        if ($request->exists('enabled_property_type_ids') || $request->boolean('property_types_submitted')) {
            $ids = $data['enabled_property_type_ids'] ?? [];
            $settings['enabled_property_type_ids'] = array_values(array_unique(array_filter(array_map('intval', is_array($ids) ? $ids : []))));
        }

        if ($request->hasFile('logo')) {
            $path = $request->file('logo')->store("tenants/{$tenant->id}", 'public');
            $tenant->logo_path = $path;
        }

        $tenant->fill([
            'name' => $data['name'],
            'primary_color' => $data['primary_color'] ?? $tenant->primary_color,
            'secondary_color' => $data['secondary_color'] ?? $tenant->secondary_color,
            'phone' => PakistaniPhone::normalize($data['phone'] ?? null, 'phone'),
            'whatsapp' => PakistaniPhone::normalize($data['whatsapp'] ?? null, 'whatsapp'),
            'email' => $data['email'] ?? null,
            'address' => $data['address'] ?? null,
            'settings' => $settings,
        ])->save();

        TenantCache::bump($tenant->id);

        return response()->json(['data' => $this->payload($tenant->fresh())]);
    }

    public function updateSubdomain(UpdateSubdomainRequest $request): JsonResponse
    {
        $tenant = $this->tenant();
        $this->authorize('update', $tenant);
        $data = $request->validated();

        $tenant->update([
            'subdomain' => $data['subdomain'],
            'slug' => $data['subdomain'],
        ]);
        TenantCache::bump($tenant->id);

        return response()->json(['data' => $this->payload($tenant->fresh())]);
    }

    public function requestDomain(RequestCustomDomainRequest $request): JsonResponse
    {
        $tenant = $this->tenant();
        $this->authorize('update', $tenant);
        if (! $this->planLimits->customDomainAllowed($tenant)) {
            return response()->json(['message' => 'Your plan does not include a custom domain.'], 422);
        }

        $data = $request->validated();

        $tenant->update([
            'custom_domain' => $data['custom_domain'],
            'custom_domain_status' => 'pending_dns',
        ]);

        return response()->json([
            'data' => $this->payload($tenant->fresh()),
            'dns' => [
                'type' => 'CNAME',
                'host' => $data['custom_domain'],
                'value' => config('saas.base_domain'),
            ],
        ]);
    }

    public function verifyDomain(): JsonResponse
    {
        $tenant = $this->tenant();
        $this->authorize('update', $tenant);
        if (! $tenant->custom_domain) {
            return response()->json(['message' => 'Add a custom domain before verifying DNS.'], 422);
        }

        $target = strtolower((string) config('saas.base_domain'));
        $records = @dns_get_record($tenant->custom_domain, DNS_CNAME + DNS_A) ?: [];
        $matched = collect($records)->contains(function (array $record) use ($target) {
            $value = strtolower($record['target'] ?? $record['ip'] ?? '');

            return $value === $target || str_ends_with($value, '.'.$target);
        });

        if (! $matched) {
            throw ValidationException::withMessages([
                'custom_domain' => ['DNS is not pointing to this platform yet.'],
            ]);
        }

        $tenant->update(['custom_domain_status' => 'verified']);
        TenantCache::bump($tenant->id);

        return response()->json(['data' => $this->payload($tenant->fresh())]);
    }

    public function launchDomain(): JsonResponse
    {
        $tenant = $this->tenant();
        $this->authorize('update', $tenant);
        $tenant = $this->domainLaunch->launch($tenant);
        TenantCache::bump($tenant->id);

        return response()->json([
            'data' => $this->payload($tenant),
            'message' => 'Custom domain is live.',
        ]);
    }

    public function completeOnboarding(): JsonResponse
    {
        $tenant = $this->tenant();
        $this->authorize('update', $tenant);
        $tenant->update(['onboarding_completed_at' => now()]);

        return response()->json(['data' => $this->payload($tenant->fresh())]);
    }

    private function tenant(): Tenant
    {
        return $this->tenantContext->get() ?? abort(404, 'Website not found');
    }

    private function payload(Tenant $tenant): array
    {
        return [
            'id' => $tenant->id,
            'name' => $tenant->name,
            'subdomain' => $tenant->subdomain,
            'custom_domain' => $tenant->custom_domain,
            'custom_domain_status' => $tenant->custom_domain_status,
            'status' => $tenant->status,
            'logo_url' => $tenant->logo_path ? Storage::disk('public')->url($tenant->logo_path) : null,
            'primary_color' => $tenant->primary_color,
            'secondary_color' => $tenant->secondary_color,
            'phone' => $tenant->phone,
            'whatsapp' => $tenant->whatsapp,
            'email' => $tenant->email,
            'address' => $tenant->address,
            'about_text' => $tenant->settings['about_text'] ?? null,
            'facebook' => $tenant->settings['facebook'] ?? null,
            'instagram' => $tenant->settings['instagram'] ?? null,
            'heading_font' => Typography::heading($tenant->settings),
            'body_font' => Typography::body($tenant->settings),
            'available_fonts' => Typography::catalog(),
            'enabled_property_type_ids' => array_values(array_map('intval', $tenant->settings['enabled_property_type_ids'] ?? [])),
            'property_types' => PropertyType::query()->where('is_active', true)->orderBy('sort_order')->get(['id', 'name', 'slug', 'category']),
            'onboarding_completed_at' => $tenant->onboarding_completed_at,
            'custom_domain_allowed' => $this->planLimits->customDomainAllowed($tenant),
            'sms_alerts_enabled' => (bool) ($tenant->settings['sms_alerts_enabled'] ?? true),
            'whatsapp_lead_notice' => (bool) ($tenant->settings['whatsapp_lead_notice'] ?? true),
            'google_analytics_id' => $tenant->settings['google_analytics_id'] ?? null,
            'google_site_verification' => $tenant->settings['google_site_verification'] ?? null,
            'public_site_url' => $this->canonicalUrl->base($tenant),
            'embed_script' => '<script src="'.$this->canonicalUrl->absolute($tenant, '/embed/calculator.js').'" async></script>',
        ];
    }
}
