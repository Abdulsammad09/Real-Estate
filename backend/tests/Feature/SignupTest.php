<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SignupTest extends TestCase
{
    use RefreshDatabase;

    public function test_signup_creates_pending_tenant_subscription_and_payment(): void
    {
        $plan = $this->starterPlan();

        $this->postJson('/api/v1/signup', $this->payload($plan))
            ->assertCreated()
            ->assertJsonPath('data.tenant.status', Tenant::STATUS_PENDING)
            ->assertJsonPath('data.tenant.subdomain', 'alpha-homes')
            ->assertJsonPath('data.user.role', User::ROLE_AGENCY_OWNER)
            ->assertJsonPath('data.user.email', 'owner@alpha.test')
            ->assertJsonPath('data.subscription.status', Subscription::STATUS_PENDING)
            ->assertJsonPath('data.payment.status', Payment::STATUS_PENDING)
            ->assertJsonPath('data.payment.amount', 5000)
            ->assertJsonPath('message', 'Agency signup received. Your account is pending until the subscription is activated.');

        $tenant = Tenant::query()->where('subdomain', 'alpha-homes')->first();
        $this->assertNotNull($tenant);
        $this->assertSame(Tenant::STATUS_PENDING, $tenant->status);
        $this->assertSame(1, $tenant->subscriptions()->count());
        $this->assertSame(1, $tenant->payments()->count());
        $this->assertDatabaseHas('users', [
            'tenant_id' => $tenant->id,
            'email' => 'owner@alpha.test',
            'role' => User::ROLE_AGENCY_OWNER,
            'status' => User::STATUS_ACTIVE,
        ]);
        $this->assertDatabaseHas('subscriptions', [
            'tenant_id' => $tenant->id,
            'plan_id' => $plan->id,
            'status' => Subscription::STATUS_PENDING,
        ]);
        $this->assertDatabaseHas('payments', [
            'tenant_id' => $tenant->id,
            'status' => Payment::STATUS_PENDING,
            'amount' => 5000,
        ]);
    }

    public function test_signup_stores_payment_proof_on_the_pending_payment(): void
    {
        Storage::fake('public');
        $plan = $this->starterPlan();

        $this->post('/api/v1/signup', [
            ...$this->payload($plan),
            'proof' => UploadedFile::fake()->image('receipt.jpg'),
            'reference_no' => 'TXN-99',
        ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.payment.reference_no', 'TXN-99');

        $payment = Payment::query()->first();
        $this->assertNotNull($payment?->proof_image_path);
        Storage::disk('public')->assertExists($payment->proof_image_path);
        $this->assertSame(Payment::STATUS_PENDING, $payment->status);
    }

    public function test_email_must_be_unique_for_the_whole_product(): void
    {
        $plan = $this->starterPlan();
        User::factory()->superAdmin()->create(['email' => 'owner@alpha.test']);

        $this->postJson('/api/v1/signup', $this->payload($plan))
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'This email is already used by another account.');
    }

    public function test_reserved_subdomain_is_rejected(): void
    {
        $plan = $this->starterPlan();

        $this->postJson('/api/v1/signup', [
            ...$this->payload($plan),
            'subdomain' => 'admin',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.subdomain.0', 'This subdomain is reserved.');
    }

    public function test_taken_subdomain_is_rejected(): void
    {
        $plan = $this->starterPlan();
        Tenant::factory()->create(['subdomain' => 'alpha-homes', 'slug' => 'taken']);

        $this->postJson('/api/v1/signup', $this->payload($plan))
            ->assertUnprocessable()
            ->assertJsonPath('errors.subdomain.0', 'This subdomain is already taken.');
    }

    public function test_owner_can_log_in_after_signup(): void
    {
        $plan = $this->starterPlan();

        $this->postJson('/api/v1/signup', $this->payload($plan))->assertCreated();

        $this->postJson('/api/v1/auth/login', [
            'email' => 'owner@alpha.test',
            'password' => 'password123',
        ], [
            'X-Tenant-Host' => 'alpha-homes.localhost',
        ])
            ->assertOk()
            ->assertJsonPath('user.role', User::ROLE_AGENCY_OWNER)
            ->assertJsonStructure(['token']);
    }

    public function test_admin_activation_updates_the_signup_subscription_and_payment(): void
    {
        $plan = $this->starterPlan();
        $admin = User::factory()->superAdmin()->create();

        $this->postJson('/api/v1/signup', $this->payload($plan))->assertCreated();

        $tenant = Tenant::query()->where('subdomain', 'alpha-homes')->firstOrFail();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/subscriptions/activate', [
                'tenant_id' => $tenant->id,
                'plan_id' => $plan->id,
                'amount' => 5000,
                'method' => 'bank_transfer',
                'reference_no' => 'TXN-1',
            ])
            ->assertCreated();

        $this->assertSame(Tenant::STATUS_ACTIVE, $tenant->fresh()->status);
        $this->assertSame(1, $tenant->subscriptions()->count());
        $this->assertSame(1, $tenant->payments()->count());
        $this->assertDatabaseHas('subscriptions', [
            'tenant_id' => $tenant->id,
            'status' => Subscription::STATUS_ACTIVE,
        ]);
        $this->assertDatabaseHas('payments', [
            'tenant_id' => $tenant->id,
            'status' => Payment::STATUS_RECORDED,
            'reference_no' => 'TXN-1',
        ]);
    }

    public function test_subdomain_availability_check(): void
    {
        Tenant::factory()->create(['subdomain' => 'taken-name', 'slug' => 'taken-name']);

        $this->getJson('/api/v1/signup/subdomain?subdomain=fresh-name')
            ->assertOk()
            ->assertJsonPath('available', true);

        $this->getJson('/api/v1/signup/subdomain?subdomain=taken-name')
            ->assertOk()
            ->assertJsonPath('available', false);

        $this->getJson('/api/v1/signup/subdomain?subdomain=admin')
            ->assertUnprocessable()
            ->assertJsonPath('errors.subdomain.0', 'This subdomain is reserved.');
    }

    public function test_public_plans_lists_active_plans_only(): void
    {
        $this->starterPlan();
        Plan::query()->create([
            'name' => 'Hidden',
            'slug' => 'hidden',
            'price_monthly' => 9000,
            'price_yearly' => 90000,
            'max_listings' => 10,
            'max_agents' => 1,
            'max_images_per_listing' => 5,
            'custom_domain_allowed' => false,
            'is_active' => false,
        ]);

        $this->getJson('/api/v1/plans')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'starter');
    }

    private function starterPlan(): Plan
    {
        return Plan::query()->create([
            'name' => 'Starter',
            'slug' => 'starter',
            'price_monthly' => 5000,
            'price_yearly' => 50000,
            'max_listings' => 20,
            'max_agents' => 3,
            'max_images_per_listing' => 10,
            'custom_domain_allowed' => false,
            'is_active' => true,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(Plan $plan): array
    {
        return [
            'agency_name' => 'Alpha Homes',
            'owner_name' => 'Ayesha Khan',
            'phone' => '03001234567',
            'email' => 'owner@alpha.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'subdomain' => 'alpha-homes',
            'plan_id' => $plan->id,
            'method' => 'bank_transfer',
        ];
    }
}
