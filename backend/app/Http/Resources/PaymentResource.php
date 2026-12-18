<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'subscription_id' => $this->subscription_id,
            'amount' => $this->amount,
            'method' => $this->method,
            'reference_no' => $this->reference_no,
            'proof_image_path' => $this->proof_image_path,
            'paid_at' => $this->paid_at,
            'status' => $this->status,
        ];
    }
}
