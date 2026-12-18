<?php

namespace Tests\Feature;

use App\Mail\AgentInviteMail;
use App\Models\AgentInvite;
use App\Models\Area;
use App\Models\City;
use App\Models\Plan;
use App\Models\PropertyType;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class TeamTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_invite_an_agent_and_mail_is_sent(): void
    {
        Mail::fake();
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/team', [
                'name' => 'Sara Agent',
                'email' => 'sara@alpha.test',
                'phone' => '03001234567',
            ], $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('data.email', 'sara@alpha.test')
            ->assertJsonPath('data.status', 'invited')
            ->assertJsonPath('data.phone', '+923001234567');

        Mail::assertSent(AgentInviteMail::class, function (AgentInviteMail $mail) {
            return $mail->hasTo('sara@alpha.test') && $mail->plainToken !== '';
        });

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/plan-usage', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('agents_used', 1);
    }

    public function test_email_must_be_unique_across_the_product(): void
    {
        Mail::fake();
        [$tenant, $owner] = $this->agency();
        User::factory()->superAdmin()->create(['email' => 'taken@example.com']);

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/team', [
                'name' => 'Taken',
                'email' => 'taken@example.com',
            ], $this->host($tenant))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email'])
            ->assertJsonPath('errors.email.0', 'This email is already used by another account.');
    }

    public function test_owner_can_list_the_team(): void
    {
        Mail::fake();
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/team', [
                'name' => 'Sara Agent',
                'email' => 'sara@alpha.test',
            ], $this->host($tenant))
            ->assertCreated();

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/team', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.email', 'sara@alpha.test')
            ->assertJsonPath('data.0.status', 'invited')
            ->assertJsonPath('data.0.role', 'agent');
    }

    public function test_plan_max_agents_is_enforced(): void
    {
        Mail::fake();
        [$tenant, $owner] = $this->agency(maxAgents: 1);

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/team', [
                'name' => 'First Agent',
                'email' => 'first@alpha.test',
            ], $this->host($tenant))
            ->assertCreated();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/team', [
                'name' => 'Second Agent',
                'email' => 'second@alpha.test',
            ], $this->host($tenant))
            ->assertStatus(422)
            ->assertJsonPath('errors.email.0', 'Your plan allows only 1 agent. Please upgrade your plan.');
    }

    public function test_agent_can_set_password_from_invite_token_and_log_in(): void
    {
        Mail::fake();
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/team', [
                'name' => 'Sara Agent',
                'email' => 'sara@alpha.test',
            ], $this->host($tenant))
            ->assertCreated();

        $token = null;
        Mail::assertSent(AgentInviteMail::class, function (AgentInviteMail $mail) use (&$token) {
            $token = $mail->plainToken;

            return true;
        });

        $this->postJson('/api/v1/auth/login', [
            'email' => 'sara@alpha.test',
            'password' => 'password123',
        ], $this->host($tenant))->assertUnprocessable();

        $this->postJson('/api/v1/auth/accept-invite', [
            'email' => 'sara@alpha.test',
            'token' => $token,
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('user.status', 'active');

        $this->postJson('/api/v1/auth/login', [
            'email' => 'sara@alpha.test',
            'password' => 'password123',
        ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('user.role', 'agent');
    }

    public function test_owner_can_resend_an_invite_and_the_old_token_stops_working(): void
    {
        Mail::fake();
        [$tenant, $owner] = $this->agency();

        $created = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/team', [
                'name' => 'Sara Agent',
                'email' => 'sara@alpha.test',
            ], $this->host($tenant))
            ->assertCreated();

        $firstToken = null;
        Mail::assertSent(AgentInviteMail::class, function (AgentInviteMail $mail) use (&$firstToken) {
            $firstToken = $mail->plainToken;

            return true;
        });

        Mail::fake();
        $agentId = $created->json('data.id');

        $this->actingAs($owner, 'sanctum')
            ->postJson("/api/v1/panel/team/{$agentId}/resend", [], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.email', 'sara@alpha.test');

        $secondToken = null;
        Mail::assertSent(AgentInviteMail::class, function (AgentInviteMail $mail) use (&$secondToken) {
            $secondToken = $mail->plainToken;

            return $mail->hasTo('sara@alpha.test');
        });

        $this->assertNotSame($firstToken, $secondToken);

        $this->postJson('/api/v1/auth/accept-invite', [
            'email' => 'sara@alpha.test',
            'token' => $firstToken,
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ], $this->host($tenant))
            ->assertUnprocessable()
            ->assertJsonPath('errors.token.0', 'This invitation is invalid or has expired.');

        $this->postJson('/api/v1/auth/accept-invite', [
            'email' => 'sara@alpha.test',
            'token' => $secondToken,
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('user.status', 'active');
    }

    public function test_owner_can_deactivate_and_reactivate_an_agent(): void
    {
        Mail::fake();
        [$tenant, $owner] = $this->agency();

        $created = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/team', [
                'name' => 'Sara Agent',
                'email' => 'sara@alpha.test',
            ], $this->host($tenant))
            ->assertCreated();

        $agentId = $created->json('data.id');
        $token = null;
        Mail::assertSent(AgentInviteMail::class, function (AgentInviteMail $mail) use (&$token) {
            $token = $mail->plainToken;

            return true;
        });

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/team/{$agentId}/status", ['status' => 'inactive'], $this->host($tenant))
            ->assertUnprocessable()
            ->assertJsonPath('errors.status.0', 'The agent must accept the invitation before the account can be activated or deactivated.');

        $this->postJson('/api/v1/auth/accept-invite', [
            'email' => 'sara@alpha.test',
            'token' => $token,
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ], $this->host($tenant))->assertOk();

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/team/{$agentId}/status", ['status' => 'inactive'], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.status', 'inactive');

        $this->postJson('/api/v1/auth/login', [
            'email' => 'sara@alpha.test',
            'password' => 'password123',
        ], $this->host($tenant))
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'Your account is inactive.');

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/team/{$agentId}/status", ['status' => 'active'], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.status', 'active');

        $this->postJson('/api/v1/auth/login', [
            'email' => 'sara@alpha.test',
            'password' => 'password123',
        ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('user.role', 'agent');
    }

    public function test_expired_invite_token_is_rejected(): void
    {
        Mail::fake();
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/team', [
                'name' => 'Sara Agent',
                'email' => 'sara@alpha.test',
            ], $this->host($tenant))
            ->assertCreated();

        $token = null;
        Mail::assertSent(AgentInviteMail::class, function (AgentInviteMail $mail) use (&$token) {
            $token = $mail->plainToken;

            return true;
        });

        AgentInvite::query()->withoutTenant()->update(['expires_at' => now()->subMinute()]);

        $this->postJson('/api/v1/auth/accept-invite', [
            'email' => 'sara@alpha.test',
            'token' => $token,
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ], $this->host($tenant))
            ->assertUnprocessable()
            ->assertJsonPath('errors.token.0', 'This invitation is invalid or has expired.');
    }

    public function test_agent_cannot_manage_the_team(): void
    {
        [$tenant] = $this->agency();
        $agent = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/team', $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->postJson('/api/v1/panel/team', [
                'name' => 'Other',
                'email' => 'other@alpha.test',
            ], $this->host($tenant))
            ->assertForbidden();
    }

    public function test_agent_sees_only_assigned_properties_after_invite(): void
    {
        Mail::fake();
        $this->seed(MasterDataSeeder::class);
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/team', [
                'name' => 'Sara Agent',
                'email' => 'sara@alpha.test',
            ], $this->host($tenant))
            ->assertCreated();

        $sara = User::query()->where('email', 'sara@alpha.test')->firstOrFail();
        $sara->forceFill(['status' => User::STATUS_ACTIVE, 'password' => 'password'])->save();

        $other = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload(['agent_id' => $sara->id, 'title' => 'Sara House']), $this->host($tenant))
            ->assertCreated();
        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload(['agent_id' => $other->id, 'title' => 'Other House']), $this->host($tenant))
            ->assertCreated();

        $this->actingAs($sara, 'sanctum')
            ->getJson('/api/v1/panel/properties', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Sara House');
    }

    private function agency(int $maxAgents = 5): array
    {
        $tenant = Tenant::factory()->create([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
            'status' => Tenant::STATUS_ACTIVE,
        ]);

        $plan = Plan::query()->create([
            'name' => 'Starter',
            'slug' => 'starter',
            'price_monthly' => 5000,
            'price_yearly' => 50000,
            'max_listings' => 20,
            'max_agents' => $maxAgents,
            'max_images_per_listing' => 10,
            'custom_domain_allowed' => false,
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

    private function listingPayload(array $overrides = []): array
    {
        $city = City::query()->where('slug', 'lahore')->firstOrFail();
        $area = Area::query()->where('city_id', $city->id)->where('slug', 'dha-phase-6')->firstOrFail();
        $type = PropertyType::query()->where('slug', 'house')->firstOrFail();

        return array_merge([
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
        ], $overrides);
    }

    private function host(Tenant $tenant): array
    {
        return ['X-Tenant-Host' => $tenant->subdomain.'.localhost'];
    }
}
