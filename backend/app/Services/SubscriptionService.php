<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Services\InvoiceService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class SubscriptionService
{
    public function __construct(private InvoiceService $invoices) {}

    public function activate(Subscription $subscription, array $payment, int $recordedBy): Subscription
    {
        return DB::transaction(function () use ($subscription, $payment, $recordedBy) {
            $startsAt = isset($payment['starts_at'])
                ? Carbon::parse($payment['starts_at'])
                : now();
            $endsAt = isset($payment['ends_at'])
                ? Carbon::parse($payment['ends_at'], 'Asia/Karachi')->endOfDay()->utc()
                : $startsAt->copy()->timezone('Asia/Karachi')->addMonth()->endOfDay()->utc();

            $subscription->forceFill([
                'status' => Subscription::STATUS_ACTIVE,
                'starts_at' => $startsAt,
                'ends_at' => $endsAt,
            ])->save();

            $pending = $subscription->payments()
                ->where('status', Payment::STATUS_PENDING)
                ->latest('id')
                ->first();

            $payload = [
                'tenant_id' => $subscription->tenant_id,
                'subscription_id' => $subscription->id,
                'amount' => $payment['amount'],
                'method' => $payment['method'],
                'reference_no' => $payment['reference_no'] ?? null,
                'proof_image_path' => $payment['proof_image_path'] ?? $pending?->proof_image_path,
                'paid_at' => $payment['paid_at'] ?? now(),
                'recorded_by' => $recordedBy,
                'status' => Payment::STATUS_RECORDED,
            ];

            if ($pending) {
                $pending->forceFill($payload)->save();
                $recorded = $pending;
            } else {
                $recorded = Payment::query()->create($payload);
            }

            $this->invoices->issueFor($recorded);

            $subscription->tenant->forceFill([
                'status' => Tenant::STATUS_ACTIVE,
            ])->save();

            return $subscription->fresh(['plan', 'tenant', 'payments']);
        });
    }

    public function extend(Subscription $subscription, Carbon $endsAt): Subscription
    {
        return DB::transaction(function () use ($subscription, $endsAt) {
            $subscription->forceFill([
                'status' => Subscription::STATUS_ACTIVE,
                'ends_at' => $endsAt,
            ])->save();

            if ($subscription->tenant->status !== Tenant::STATUS_SUSPENDED) {
                $subscription->tenant->forceFill([
                    'status' => Tenant::STATUS_ACTIVE,
                ])->save();
            }

            return $subscription->fresh(['plan', 'tenant']);
        });
    }

    public function expireDue(): int
    {
        $expired = 0;

        Subscription::query()
            ->where('status', Subscription::STATUS_ACTIVE)
            ->whereNotNull('ends_at')
            ->where('ends_at', '<', now())
            ->each(function (Subscription $subscription) use (&$expired) {
                DB::transaction(function () use ($subscription, &$expired) {
                    $subscription->forceFill(['status' => Subscription::STATUS_EXPIRED])->save();

                    $tenant = $subscription->tenant;
                    if ($tenant && $tenant->status !== Tenant::STATUS_SUSPENDED) {
                        $stillActive = $tenant->subscriptions()
                            ->where('status', Subscription::STATUS_ACTIVE)
                            ->where('id', '!=', $subscription->id)
                            ->exists();

                        if (! $stillActive) {
                            $tenant->forceFill(['status' => Tenant::STATUS_EXPIRED])->save();
                        }
                    }

                    $expired++;
                });
            });

        return $expired;
    }
}
