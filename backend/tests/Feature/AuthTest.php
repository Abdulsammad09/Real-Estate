<?php

namespace Tests\Feature;

use App\Mail\PasswordResetMail;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_super_admin_logs_in_on_the_admin_host(): void
    {
        $admin = User::factory()->superAdmin()->create([
            'email' => 'admin@example.com',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@example.com',
            'password' => 'password',
        ], [
            'X-Tenant-Host' => 'admin.localhost',
        ])
            ->assertOk()
            ->assertJsonPath('user.id', $admin->id)
            ->assertJsonPath('user.role', 'super_admin')
            ->assertJsonStructure(['token']);
    }

    public function test_super_admin_logs_in_on_the_main_domain(): void
    {
        $admin = User::factory()->superAdmin()->create([
            'email' => 'admin@example.com',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@example.com',
            'password' => 'password',
        ], [
            'X-Tenant-Host' => 'localhost',
        ])
            ->assertOk()
            ->assertJsonPath('user.id', $admin->id)
            ->assertJsonPath('user.role', 'super_admin');
    }

    public function test_agency_user_logs_in_only_on_their_tenant_host(): void
    {
        $tenant = Tenant::factory()->create(['subdomain' => 'alpha', 'slug' => 'alpha']);
        $owner = User::factory()->agencyOwner()->create([
            'tenant_id' => $tenant->id,
            'email' => 'owner@alpha.test',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'owner@alpha.test',
            'password' => 'password',
        ], [
            'X-Tenant-Host' => 'alpha.localhost',
        ])
            ->assertOk()
            ->assertJsonPath('user.id', $owner->id);
    }

    public function test_agency_user_logs_in_on_the_shared_main_domain(): void
    {
        $tenant = Tenant::factory()->create(['subdomain' => 'alpha', 'slug' => 'alpha']);
        $owner = User::factory()->agencyOwner()->create([
            'tenant_id' => $tenant->id,
            'email' => 'owner@alpha.test',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'owner@alpha.test',
            'password' => 'password',
        ], [
            'X-Tenant-Host' => 'localhost',
        ])
            ->assertOk()
            ->assertJsonPath('user.id', $owner->id)
            ->assertJsonPath('user.tenant_id', $tenant->id);
    }

    public function test_tenant_a_user_cannot_log_in_on_tenant_b(): void
    {
        $tenantA = Tenant::factory()->create(['subdomain' => 'alpha', 'slug' => 'alpha']);
        Tenant::factory()->create(['subdomain' => 'beta', 'slug' => 'beta']);
        User::factory()->agencyOwner()->create([
            'tenant_id' => $tenantA->id,
            'email' => 'owner@alpha.test',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'owner@alpha.test',
            'password' => 'password',
        ], [
            'X-Tenant-Host' => 'beta.localhost',
        ])->assertUnprocessable();
    }

    public function test_inactive_user_cannot_log_in(): void
    {
        $tenant = Tenant::factory()->create(['subdomain' => 'alpha', 'slug' => 'alpha']);
        User::factory()->agencyOwner()->inactive()->create([
            'tenant_id' => $tenant->id,
            'email' => 'owner@alpha.test',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'owner@alpha.test',
            'password' => 'password',
        ], [
            'X-Tenant-Host' => 'alpha.localhost',
        ])
            ->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'Your account is inactive.');
    }

    public function test_wrong_role_gets_forbidden(): void
    {
        $tenant = Tenant::factory()->create(['subdomain' => 'alpha', 'slug' => 'alpha']);
        $agent = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/admin/dashboard')
            ->assertForbidden();
    }

    public function test_login_is_rate_limited(): void
    {
        $tenant = Tenant::factory()->create(['subdomain' => 'alpha', 'slug' => 'alpha']);
        User::factory()->agencyOwner()->create([
            'tenant_id' => $tenant->id,
            'email' => 'owner@alpha.test',
        ]);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/v1/auth/login', [
                'email' => 'owner@alpha.test',
                'password' => 'wrong-password',
            ], [
                'X-Tenant-Host' => 'alpha.localhost',
            ]);
        }

        $this->postJson('/api/v1/auth/login', [
            'email' => 'owner@alpha.test',
            'password' => 'wrong-password',
        ], [
            'X-Tenant-Host' => 'alpha.localhost',
        ])->assertStatus(429);

        RateLimiter::clear('owner@alpha.test|127.0.0.1');
    }

    public function test_me_and_logout(): void
    {
        $admin = User::factory()->superAdmin()->create();
        $token = $admin->createToken('panel')->plainTextToken;

        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.id', $admin->id);

        $this->withToken($token)
            ->postJson('/api/v1/auth/logout')
            ->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_forgot_password_sends_a_reset_notification(): void
    {
        Mail::fake();

        $user = User::factory()->superAdmin()->create([
            'email' => 'admin@example.com',
        ]);

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'admin@example.com',
        ])->assertOk();

        Mail::assertSent(PasswordResetMail::class, function (PasswordResetMail $mail) use ($user) {
            return $mail->hasTo($user->email);
        });
    }
}
