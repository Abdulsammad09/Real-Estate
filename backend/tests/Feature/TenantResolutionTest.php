<?php

namespace Tests\Feature;

use App\Models\Tenant;
use App\Support\TenantContext;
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
