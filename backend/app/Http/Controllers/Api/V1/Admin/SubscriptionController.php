<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ActivateSubscriptionRequest;
use App\Http\Resources\SubscriptionResource;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Services\SubscriptionService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SubscriptionController extends Controller
{
    public function __construct(private SubscriptionService $subscriptions) {}

    public function index(): AnonymousResourceCollection
    {
        return SubscriptionResource::collection(
            Subscription::query()->with(['plan', 'tenant'])->latest('id')->paginate(20)
        );
    }

    public function activate(ActivateSubscriptionRequest $request): JsonResponse
    {
        $data = $request->validated();
        $proofPath = null;

        if ($request->hasFile('proof')) {
            $proofPath = $request->file('proof')->store('payments', 'public');
        }

        $tenant = Tenant::query()->findOrFail($data['tenant_id']);

        $subscription = $tenant->subscriptions()
            ->where('status', Subscription::STATUS_PENDING)
            ->latest('id')
            ->first();

        if (! $subscription) {
            $subscription = Subscription::query()->create([
                'tenant_id' => $tenant->id,
                'plan_id' => $data['plan_id'],
                'status' => Subscription::STATUS_PENDING,
                'notes' => $data['notes'] ?? null,
            ]);
        } else {
            $subscription->forceFill([
                'plan_id' => $data['plan_id'],
                'notes' => $data['notes'] ?? $subscription->notes,
            ])->save();
        }

        $subscription = $this->subscriptions->activate($subscription, [
            'amount' => $data['amount'],
            'method' => $data['method'],
            'reference_no' => $data['reference_no'] ?? null,
            'proof_image_path' => $proofPath,
            'starts_at' => $data['starts_at'] ?? null,
            'ends_at' => $data['ends_at'] ?? null,
        ], $request->user()->id);

        return (new SubscriptionResource($subscription))->response()->setStatusCode(201);
    }

    public function extend(Request $request, Subscription $subscription): SubscriptionResource
    {
        $data = $request->validate([
            'ends_at' => ['required', 'date', 'after:now'],
        ]);

        $endsAt = Carbon::parse($data['ends_at'], 'Asia/Karachi')->endOfDay()->utc();

        return new SubscriptionResource(
            $this->subscriptions->extend($subscription, $endsAt)
        );
    }
}
