<?php

namespace Tests\Feature;

use App\Mail\AgencyWelcomeMail;
use App\Mail\NewLeadMail;
use App\Mail\PasswordResetMail;
use App\Models\Lead;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class MailTest extends TestCase
{
    use RefreshDatabase;

    public function test_forgot_password_sends_a_reset_mail(): void
    {
        Mail::fake();

        $user = User::factory()->superAdmin()->create([
            'email' => 'admin@example.com',
        ]);

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'admin@example.com',
        ])->assertOk();

        Mail::assertSent(PasswordResetMail::class, function (PasswordResetMail $mail) use ($user) {
            return $mail->hasTo($user->email)
                && $mail->token !== ''
                && str_contains($mail->resetUrl(), '/admin/reset-password?');
        });
    }

    public function test_forgot_password_does_not_mail_an_unknown_email(): void
    {
        Mail::fake();

        $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'missing@example.com',
        ])->assertOk();

        Mail::assertNothingSent();
    }

    public function test_public_inquiry_mails_the_agency_owner(): void
    {
        Mail::fake();
        [$tenant, $owner] = $this->agency();

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Ayesha Khan',
            'phone' => '03001234567',
            'email' => 'ayesha@example.com',
            'message' => 'I want to visit this house.',
        ], $this->host($tenant))
            ->assertCreated();

        Mail::assertSent(NewLeadMail::class, function (NewLeadMail $mail) use ($owner) {
            return $mail->hasTo($owner->email)
                && $mail->lead->name === 'Ayesha Khan'
                && $mail->owner->is($owner);
        });
    }

    public function test_honeypot_inquiry_does_not_send_mail(): void
    {
        Mail::fake();
        [$tenant] = $this->agency();

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Spam Bot',
            'phone' => '03001234567',
            'website' => 'https://spam.test',
        ], $this->host($tenant))
            ->assertCreated();

        Mail::assertNothingSent();
        $this->assertSame(0, Lead::query()->withoutTenant()->count());
    }

    public function test_super_admin_creating_a_tenant_sends_welcome_mail(): void
    {
        Mail::fake();
        $admin = User::factory()->superAdmin()->create();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/tenants', [
                'name' => 'Alpha Homes',
                'slug' => 'alpha-homes',
                'subdomain' => 'alpha-homes',
                'email' => 'owner@alpha-homes.test',
            ])
            ->assertCreated();

        Mail::assertSent(AgencyWelcomeMail::class, function (AgencyWelcomeMail $mail) {
            return $mail->hasTo('owner@alpha-homes.test')
                && $mail->tenant->name === 'Alpha Homes';
        });
    }

    public function test_tenant_create_without_email_does_not_send_welcome_mail(): void
    {
        Mail::fake();
        $admin = User::factory()->superAdmin()->create();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/tenants', [
                'name' => 'Beta Homes',
                'slug' => 'beta-homes',
                'subdomain' => 'beta-homes',
            ])
            ->assertCreated();

        Mail::assertNotSent(AgencyWelcomeMail::class);
    }

    private function agency(): array
    {
        $this->seed(MasterDataSeeder::class);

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
            'max_agents' => 5,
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

        $owner = User::factory()->agencyOwner()->create([
            'tenant_id' => $tenant->id,
            'email' => 'owner@alpha.test',
        ]);

        return [$tenant, $owner];
    }

    private function host(Tenant $tenant): array
    {
        return ['X-Tenant-Host' => $tenant->subdomain.'.localhost'];
    }
}
