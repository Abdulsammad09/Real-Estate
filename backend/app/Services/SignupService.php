<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use App\Support\PakistaniPhone;
use App\Support\Slug;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SignupService
{
    /**
     * @param  array<string, mixed>  $data
     * @return array{tenant: Tenant, user: User, subscription: Subscription, payment: Payment}
     */
    public function register(array $data, ?UploadedFile $proof = null): array
    {
        return DB::transaction(function () use ($data, $proof) {
            $plan = Plan::query()->whereKey($data['plan_id'])->where('is_active', true)->firstOrFail();
            $cycle = $data['billing_cycle'] ?? 'monthly';
            $amount = $cycle === 'yearly' ? $plan->price_yearly : $plan->price_monthly;
            $phone = PakistaniPhone::normalize($data['phone'], 'phone');
            $proofPath = $proof?->store('payments', 'public');

            $tenant = Tenant::query()->create([
                'name' => $data['agency_name'],
                'slug' => $this->uniqueSlug($data['agency_name']),
                'subdomain' => $data['subdomain'],
                'status' => Tenant::STATUS_PENDING,
                'phone' => $phone,
                'whatsapp' => $phone,
                'email' => $data['email'],
            ]);

            $user = User::query()->create([
                'tenant_id' => $tenant->id,
                'name' => $data['owner_name'],
                'email' => $data['email'],
                'password' => $data['password'],
                'role' => User::ROLE_AGENCY_OWNER,
                'phone' => $phone,
                'status' => User::STATUS_ACTIVE,
            ]);

            $subscription = Subscription::query()->create([
                'tenant_id' => $tenant->id,
                'plan_id' => $plan->id,
                'status' => Subscription::STATUS_PENDING,
                'notes' => $cycle === 'yearly' ? 'Yearly billing requested at signup.' : null,
            ]);

            $payment = Payment::query()->create([
                'tenant_id' => $tenant->id,
                'subscription_id' => $subscription->id,
                'amount' => $amount,
                'method' => $data['method'] ?? 'bank_transfer',
                'reference_no' => $data['reference_no'] ?? null,
                'proof_image_path' => $proofPath,
                'status' => Payment::STATUS_PENDING,
            ]);

            return [
                'tenant' => $tenant,
                'user' => $user,
                'subscription' => $subscription->load('plan'),
                'payment' => $payment,
            ];
        });
    }

    public function subdomainAvailable(string $subdomain): bool
    {
        if (in_array($subdomain, config('saas.reserved_subdomains', []), true)) {
            return false;
        }

        return ! Tenant::query()->where('subdomain', $subdomain)->exists();
    }

    private function uniqueSlug(string $name): string
    {
        $base = Slug::make($name);
        if ($base === '') {
            $base = 'agency';
        }

        $slug = $base;
        $suffix = 2;

        while (Tenant::query()->where('slug', $slug)->exists()) {
            $slug = $base.'-'.$suffix;
            $suffix++;

            if ($suffix > 50) {
                $slug = $base.'-'.Str::lower(Str::random(6));
                break;
            }
        }

        return $slug;
    }
}
