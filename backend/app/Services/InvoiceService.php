<?php

namespace App\Services;

use App\Models\Invoice;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;

class InvoiceService
{
    public function issueFor(Payment $payment): Invoice
    {
        $existing = Invoice::query()->withoutTenant()->where('payment_id', $payment->id)->first();
        if ($existing) {
            return $existing;
        }

        return DB::transaction(function () use ($payment) {
            $next = Invoice::query()->withoutTenant()->where('tenant_id', $payment->tenant_id)->lockForUpdate()->count() + 1;
            $invoice = new Invoice([
                'subscription_id' => $payment->subscription_id,
                'payment_id' => $payment->id,
                'number' => 'INV-'.str_pad((string) $next, 5, '0', STR_PAD_LEFT),
                'amount' => $payment->amount,
                'status' => 'issued',
                'issued_at' => $payment->paid_at ?? now(),
            ]);
            $invoice->tenant_id = $payment->tenant_id;
            $invoice->save();

            return $invoice;
        });
    }

    public function issueMissingForTenant(int $tenantId): void
    {
        Payment::query()
            ->where('tenant_id', $tenantId)
            ->where('status', Payment::STATUS_RECORDED)
            ->whereNotIn('id', Invoice::query()->withoutTenant()->where('tenant_id', $tenantId)->pluck('payment_id'))
            ->orderBy('id')
            ->each(fn (Payment $payment) => $this->issueFor($payment));
    }
}
