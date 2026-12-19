<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Services\InvoiceService;
use App\Support\TenantContext;
use Illuminate\Http\JsonResponse;

class InvoiceController extends Controller
{
    public function __construct(
        private InvoiceService $invoices,
        private TenantContext $tenantContext,
    ) {}

    public function index(): JsonResponse
    {
        $tenantId = $this->tenantContext->id();
        abort_if($tenantId === null, 404, 'Website not found');
        $this->invoices->issueMissingForTenant($tenantId);

        $rows = Invoice::query()
            ->with(['payment:id,method,reference_no,paid_at', 'subscription.plan:id,name'])
            ->latest('id')
            ->get()
            ->map(fn (Invoice $invoice) => $this->row($invoice));

        return response()->json(['data' => $rows]);
    }

    public function show(Invoice $invoice): JsonResponse
    {
        $invoice->load(['payment', 'subscription.plan']);

        return response()->json(['data' => $this->row($invoice)]);
    }

    private function row(Invoice $invoice): array
    {
        return [
            'id' => $invoice->id,
            'number' => $invoice->number,
            'amount' => $invoice->amount,
            'status' => $invoice->status,
            'issued_at' => $invoice->issued_at,
            'plan' => $invoice->subscription?->plan?->name,
            'method' => $invoice->payment?->method,
            'reference_no' => $invoice->payment?->reference_no,
            'paid_at' => $invoice->payment?->paid_at,
        ];
    }
}
