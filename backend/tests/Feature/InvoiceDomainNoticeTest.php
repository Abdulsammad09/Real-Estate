<?php

namespace Tests\Feature;

use App\Models\Invoice;
use App\Models\NoticeLog;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class InvoiceDomainNoticeTest extends TestCase
{
    use RefreshDatabase;

    public function test_manual_activation_issues_an_invoice_the_owner_can_read(): void
    {
        $admin = User::factory()->superAdmin()->create();
        $tenant = Tenant::factory()->pending()->create([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
        ]);
        $plan = Plan::query()->create([
            'name' => 'Starter',
            'slug' => 'starter',
            'price_monthly' => 5000,
            'price_yearly' => 50000,
            'max_listings' => 20,
            'max_agents' => 3,
            'max_images_per_listing' => 10,
            'custom_domain_allowed' => false,
        ]);
        $owner = User::factory()->agencyOwner()->create(['tenant_id' => $tenant->id]);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/subscriptions/activate', [
                'tenant_id' => $tenant->id,
                'plan_id' => $plan->id,
                'amount' => 5000,
                'method' => 'bank_transfer',
                'reference_no' => 'TXN-INV',
                'ends_at' => now('Asia/Karachi')->addMonth()->toDateString(),
            ])
            ->assertCreated();

        $invoice = Invoice::query()->withoutTenant()->where('tenant_id', $tenant->id)->first();
        $this->assertNotNull($invoice);
        $this->assertSame('INV-00001', $invoice->number);
        $this->assertSame(5000, $invoice->amount);
        $this->assertSame(1, Payment::query()->where('tenant_id', $tenant->id)->count());

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/invoices', ['X-Tenant-Host' => 'alpha.localhost'])
            ->assertOk()
            ->assertJsonPath('data.0.number', 'INV-00001')
            ->assertJsonPath('data.0.amount', 5000)
            ->assertJsonPath('data.0.reference_no', 'TXN-INV');

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/invoices/'.$invoice->id, ['X-Tenant-Host' => 'alpha.localhost'])
            ->assertOk()
            ->assertJsonPath('data.number', 'INV-00001');
    }

    public function test_tls_ask_allows_only_verified_or_live_custom_domains(): void
    {
        $tenant = Tenant::factory()->create([
            'subdomain' => 'alpha',
            'custom_domain' => 'www.alphahomes.pk',
            'custom_domain_status' => 'pending_dns',
        ]);

        $this->get('/api/v1/domains/tls-ask?domain=www.alphahomes.pk')
            ->assertForbidden()
            ->assertSee('denied');

        $tenant->update(['custom_domain_status' => 'verified']);

        $this->get('/api/v1/domains/tls-ask?domain=www.alphahomes.pk')
            ->assertOk()
            ->assertSee('ok');

        $tenant->update(['custom_domain_status' => 'live']);

        $this->get('/api/v1/domains/tls-ask?domain=WWW.AlphaHomes.pk:443')
            ->assertOk()
            ->assertSee('ok');

        $this->get('/api/v1/domains/tls-ask?domain=unknown.example')
            ->assertForbidden();
    }

    public function test_launch_stays_unverified_until_https_responds(): void
    {
        [$tenant, $owner] = $this->agency(true);
        $tenant->update([
            'custom_domain' => 'www.alphahomes.pk',
            'custom_domain_status' => 'verified',
        ]);

        Http::fake([
            'https://www.alphahomes.pk' => Http::sequence()
                ->push('down', 503)
                ->push('ok', 200),
        ]);

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/settings/custom-domain/launch', [], ['X-Tenant-Host' => 'alpha.localhost'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.custom_domain.0', 'HTTPS is not ready on this custom domain yet.');

        $this->assertSame('verified', $tenant->fresh()->custom_domain_status);

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/settings/custom-domain/launch', [], ['X-Tenant-Host' => 'alpha.localhost'])
            ->assertOk()
            ->assertJsonPath('data.custom_domain_status', 'live');

        $this->getJson('/api/v1/tenant/current', ['X-Tenant-Host' => 'alpha.localhost'])
            ->assertOk()
            ->assertJsonPath('redirect_host', 'www.alphahomes.pk');

        $this->getJson('/api/v1/tenant/current', ['X-Tenant-Host' => 'www.alphahomes.pk'])
            ->assertOk()
            ->assertJsonPath('redirect_host', null);
    }

    public function test_notices_stay_pending_until_placeholder_keys_are_filled(): void
    {
        config([
            'notices.whatsapp.token' => null,
            'notices.whatsapp.phone_number_id' => null,
            'notices.sms.api_url' => null,
            'notices.sms.api_key' => null,
        ]);
        Http::fake();

        [$tenant, , $property] = $this->publishedListing();
        $tenant->update([
            'phone' => '+923001112233',
            'whatsapp' => '+923001112244',
        ]);

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Omar Ali',
            'phone' => '03005556677',
            'property_id' => $property->id,
            'message' => 'Please call me.',
        ], ['X-Tenant-Host' => $tenant->subdomain.'.localhost'])->assertCreated();

        Http::assertNothingSent();
        $this->assertSame(2, NoticeLog::query()->withoutTenant()->where('tenant_id', $tenant->id)->where('status', 'pending_config')->count());
    }

    public function test_whatsapp_and_sms_send_when_keys_are_configured(): void
    {
        config([
            'notices.whatsapp.token' => 'test-whatsapp-token',
            'notices.whatsapp.phone_number_id' => '1234567890',
            'notices.whatsapp.api_version' => 'v21.0',
            'notices.sms.api_url' => 'https://sms.example.test/send',
            'notices.sms.api_key' => 'test-sms-key',
            'notices.sms.from_number' => 'REALESTATE',
        ]);

        Http::fake([
            'https://graph.facebook.com/*' => Http::response(['messages' => [['id' => 'wamid.test']]], 200),
            'https://sms.example.test/send' => Http::response(['ok' => true], 200),
        ]);

        [$tenant, , $property] = $this->publishedListing();
        $tenant->update([
            'phone' => '+923001112233',
            'whatsapp' => '+923001112244',
        ]);

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Omar Ali',
            'phone' => '03005556677',
            'property_id' => $property->id,
            'message' => 'Please call me.',
        ], ['X-Tenant-Host' => $tenant->subdomain.'.localhost'])->assertCreated();

        Http::assertSent(function ($request) {
            return str_contains($request->url(), 'graph.facebook.com/v21.0/1234567890/messages')
                && $request['messaging_product'] === 'whatsapp'
                && $request['to'] === '923001112244';
        });
        Http::assertSent(function ($request) {
            return $request->url() === 'https://sms.example.test/send'
                && $request['to'] === '+923001112233'
                && $request['from'] === 'REALESTATE';
        });
        $this->assertSame(2, NoticeLog::query()->withoutTenant()->where('tenant_id', $tenant->id)->where('status', 'sent')->count());
    }

    private function agency(bool $customDomain = false): array
    {
        $tenant = Tenant::factory()->create([
            'name' => 'Alpha Estates',
            'subdomain' => 'alpha',
            'slug' => 'alpha',
            'status' => Tenant::STATUS_ACTIVE,
        ]);

        $plan = Plan::query()->create([
            'name' => 'Starter',
            'slug' => 'starter-alpha',
            'price_monthly' => 5000,
            'price_yearly' => 50000,
            'max_listings' => 20,
            'max_agents' => 5,
            'max_images_per_listing' => 10,
            'custom_domain_allowed' => $customDomain,
        ]);

        Subscription::query()->create([
            'tenant_id' => $tenant->id,
            'plan_id' => $plan->id,
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addMonth(),
        ]);

        $owner = User::factory()->agencyOwner()->create(['tenant_id' => $tenant->id]);

        return [$tenant, $owner];
    }

    private function publishedListing(): array
    {
        [$tenant, $owner] = $this->agency();
        $this->seed(\Database\Seeders\MasterDataSeeder::class);

        $city = \App\Models\City::query()->where('slug', 'lahore')->firstOrFail();
        $area = \App\Models\Area::query()->where('city_id', $city->id)->where('slug', 'dha-phase-6')->firstOrFail();
        $type = \App\Models\PropertyType::query()->where('slug', 'house')->firstOrFail();

        $created = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', [
                'title' => 'DHA Family House',
                'purpose' => 'sale',
                'property_type_id' => $type->id,
                'city_id' => $city->id,
                'area_id' => $area->id,
                'price' => 25000000,
                'area_value' => 10,
                'area_unit' => 'marla',
                'bedrooms' => 5,
                'status' => 'draft',
            ], ['X-Tenant-Host' => 'alpha.localhost'])
            ->assertCreated();

        $id = $created->json('data.id');
        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$id}/status", ['status' => 'published'], ['X-Tenant-Host' => 'alpha.localhost'])
            ->assertOk();

        $property = \App\Models\Property::query()->withoutTenant()->findOrFail($id);

        return [$tenant, $owner, $property];
    }
}
