<?php

namespace Tests\Feature;

use App\Models\Property;
use App\Models\PropertyType;
use App\Models\Tenant;
use App\Models\User;
use App\Support\TenantContext;
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Tests\Support\IsolationRecord;
use Tests\TestCase;

class TenantResolutionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Schema::create('isolation_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tenant_id')->constrained()->cascadeOnDelete();
            $table->string('label');
            $table->timestamps();
        });
    }

    public function test_subdomain_resolves_the_matching_tenant(): void
    {
        $tenant = Tenant::factory()->create([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
        ]);

        $this->getJson('/api/v1/tenant/current', [
            'X-Tenant-Host' => 'alpha.localhost:3000',
        ])
            ->assertOk()
            ->assertJson([
                'id' => $tenant->id,
                'subdomain' => 'alpha',
            ]);
    }

    public function test_custom_domain_resolves_before_subdomain(): void
    {
        $tenant = Tenant::factory()->create([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
            'custom_domain' => 'www.alpharealty.pk',
            'custom_domain_status' => 'verified',
        ]);

        $this->getJson('/api/v1/tenant/current', [
            'X-Tenant-Host' => 'www.alpharealty.pk',
        ])
            ->assertOk()
            ->assertJson([
                'id' => $tenant->id,
            ]);
    }

    public function test_unknown_host_returns_not_found(): void
    {
        $this->getJson('/api/v1/tenant/current', [
            'X-Tenant-Host' => 'missing.localhost',
        ])
            ->assertNotFound()
            ->assertJson([
                'message' => 'Website not found',
            ]);
    }

    public function test_unverified_custom_domain_does_not_resolve(): void
    {
        Tenant::factory()->create([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
            'custom_domain' => 'www.alpharealty.pk',
            'custom_domain_status' => 'pending_dns',
        ]);

        $this->getJson('/api/v1/tenant/current', [
            'X-Tenant-Host' => 'www.alpharealty.pk',
        ])
            ->assertNotFound()
            ->assertJson([
                'message' => 'Website not found',
            ]);
    }

    public function test_platform_hosts_are_not_treated_as_tenants(): void
    {
        Tenant::factory()->create([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
        ]);

        foreach (['admin.localhost', 'localhost', 'www.localhost', '127.0.0.1'] as $host) {
            $this->getJson('/api/v1/tenant/current', [
                'X-Tenant-Host' => $host,
            ])
                ->assertNotFound()
                ->assertJson([
                    'message' => 'Website not found',
                ]);
        }
    }

    public function test_pending_tenant_still_resolves(): void
    {
        $tenant = Tenant::factory()->pending()->create([
            'subdomain' => 'pendingco',
            'slug' => 'pendingco',
        ]);

        $this->getJson('/api/v1/tenant/current', [
            'X-Tenant-Host' => 'pendingco.localhost',
        ])
            ->assertOk()
            ->assertJson([
                'id' => $tenant->id,
                'status' => 'pending',
            ]);
    }

    public function test_expired_tenant_is_unavailable(): void
    {
        Tenant::factory()->expired()->create([
            'subdomain' => 'oldco',
            'slug' => 'oldco',
        ]);

        $this->getJson('/api/v1/tenant/current', [
            'X-Tenant-Host' => 'oldco.localhost',
        ])
            ->assertStatus(503)
            ->assertJson([
                'message' => 'This website is currently unavailable',
            ]);
    }

    public function test_tenant_a_cannot_see_tenant_b_records(): void
    {
        $tenantA = Tenant::factory()->create(['subdomain' => 'alpha', 'slug' => 'alpha']);
        $tenantB = Tenant::factory()->create(['subdomain' => 'beta', 'slug' => 'beta']);

        app(TenantContext::class)->set($tenantA);
        $recordA = IsolationRecord::query()->create(['label' => 'alpha-only']);

        app(TenantContext::class)->set($tenantB);
        IsolationRecord::query()->create(['label' => 'beta-only']);

        $visible = IsolationRecord::query()->pluck('label')->all();

        $this->assertSame(['beta-only'], $visible);
        $this->assertNull(IsolationRecord::query()->find($recordA->id));

        $this->assertSame(
            2,
            IsolationRecord::query()->withoutTenant()->count()
        );
    }

    public function test_custom_domain_request_host_resolves_the_tenant(): void
    {
        $tenant = Tenant::factory()->create([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
            'custom_domain' => 'www.alpharealty.pk',
            'custom_domain_status' => 'live',
        ]);

        $this->getJson('http://www.alpharealty.pk/api/v1/tenant/current')
            ->assertOk()
            ->assertJson([
                'id' => $tenant->id,
                'subdomain' => 'alpha',
            ]);
    }

    public function test_shared_api_host_uses_the_custom_frontend_origin(): void
    {
        $tenant = Tenant::factory()->create([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
            'custom_domain' => 'www.alpharealty.pk',
            'custom_domain_status' => 'verified',
        ]);

        $this->getJson('/api/v1/tenant/current', [
            'Origin' => 'https://www.alpharealty.pk',
        ])
            ->assertOk()
            ->assertJson([
                'id' => $tenant->id,
            ]);

        $this->getJson('/api/v1/site/settings', [
            'Origin' => 'https://www.alpharealty.pk',
        ])
            ->assertOk()
            ->assertJsonPath('data.subdomain', 'alpha');
    }

    public function test_shared_api_host_uses_the_custom_frontend_referer(): void
    {
        $tenant = Tenant::factory()->create([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
            'custom_domain' => 'alpha-estates.pk',
            'custom_domain_status' => 'live',
        ]);

        $this->getJson('/api/v1/tenant/current', [
            'Referer' => 'https://alpha-estates.pk/properties',
        ])
            ->assertOk()
            ->assertJson([
                'id' => $tenant->id,
            ]);
    }

    public function test_unverified_origin_does_not_resolve_a_tenant(): void
    {
        Tenant::factory()->create([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
            'custom_domain' => 'www.alpharealty.pk',
            'custom_domain_status' => 'pending_dns',
        ]);

        $this->getJson('/api/v1/tenant/current', [
            'Origin' => 'https://www.alpharealty.pk',
        ])
            ->assertNotFound()
            ->assertJson([
                'message' => 'Website not found',
            ]);
    }

    public function test_panel_token_resolves_the_agency_without_a_tenant_host(): void
    {
        $tenant = Tenant::factory()->create(['subdomain' => 'alpha', 'slug' => 'alpha']);
        $owner = User::factory()->agencyOwner()->create(['tenant_id' => $tenant->id]);
        $this->listing($tenant, 'Alpha only');

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/properties')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Alpha only');
    }

    public function test_panel_token_cannot_switch_to_another_agency_host(): void
    {
        $tenantA = Tenant::factory()->create(['subdomain' => 'alpha', 'slug' => 'alpha']);
        Tenant::factory()->create(['subdomain' => 'beta', 'slug' => 'beta']);
        $owner = User::factory()->agencyOwner()->create(['tenant_id' => $tenantA->id]);

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/properties', [
                'X-Tenant-Host' => 'beta.localhost',
            ])
            ->assertForbidden()
            ->assertJson([
                'message' => 'You are not allowed to do that.',
            ]);
    }

    public function test_agent_token_sees_only_their_agency_listings(): void
    {
        $tenantA = Tenant::factory()->create(['subdomain' => 'alpha', 'slug' => 'alpha']);
        $tenantB = Tenant::factory()->create(['subdomain' => 'beta', 'slug' => 'beta']);
        $agent = User::factory()->create([
            'tenant_id' => $tenantA->id,
            'role' => User::ROLE_AGENT,
        ]);
        $this->listing($tenantA, 'Alpha listing', $agent->id);
        $this->listing($tenantB, 'Beta listing');

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/properties')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Alpha listing');
    }

    public function test_creating_an_agency_also_creates_its_main_account(): void
    {
        $admin = User::factory()->superAdmin()->create();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/tenants', [
                'name' => 'New Agency',
                'slug' => 'new-agency',
                'subdomain' => 'new-agency',
                'owner_name' => 'Main Owner',
                'owner_email' => 'owner@new-agency.test',
                'owner_password' => 'password123',
            ])
            ->assertCreated();

        $this->assertDatabaseHas('users', [
            'email' => 'owner@new-agency.test',
            'role' => User::ROLE_AGENCY_OWNER,
        ]);
    }

    public function test_super_admin_sees_every_tenant_listing(): void
    {
        $tenantA = Tenant::factory()->create(['subdomain' => 'alpha', 'slug' => 'alpha']);
        $tenantB = Tenant::factory()->create(['subdomain' => 'beta', 'slug' => 'beta']);
        $this->listing($tenantA, 'Alpha listing');
        $this->listing($tenantB, 'Beta listing');
        $admin = User::factory()->superAdmin()->create();

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/properties')
            ->assertOk()
            ->assertJsonCount(2, 'data');
    }

    private function listing(Tenant $tenant, string $title, ?int $agentId = null): Property
    {
        $this->seed(MasterDataSeeder::class);
        $type = PropertyType::query()->where('slug', 'house')->firstOrFail();
        $slug = strtolower(str_replace(' ', '-', $title)).'-'.$tenant->id;

        app(TenantContext::class)->set($tenant);

        return Property::query()->create([
            'reference_code' => 'PRP-'.$tenant->id.'-'.substr(md5($title), 0, 6),
            'title' => $title,
            'slug' => $slug,
            'purpose' => 'sale',
            'property_type_id' => $type->id,
            'price' => 1000000,
            'area_value' => 5,
            'area_unit' => 'marla',
            'area_sqft' => 1125,
            'status' => Property::STATUS_PUBLISHED,
            'agent_id' => $agentId,
        ]);
    }

    public function test_soft_deleted_subdomain_can_be_reused(): void
    {
        $tenant = Tenant::factory()->create([
            'subdomain' => 'reuse',
            'slug' => 'reuse',
        ]);
        $tenant->delete();

        $again = Tenant::factory()->create([
            'subdomain' => 'reuse',
            'slug' => 'reuse',
        ]);

        $this->assertNotSame($tenant->id, $again->id);
        $this->assertSame('reuse', $again->subdomain);
    }
}
