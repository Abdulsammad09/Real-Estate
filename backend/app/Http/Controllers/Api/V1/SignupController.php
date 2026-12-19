<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\SignupRequest;
use App\Http\Requests\SignupSubdomainRequest;
use App\Http\Resources\PaymentResource;
use App\Http\Resources\PlanResource;
use App\Http\Resources\SubscriptionResource;
use App\Http\Resources\TenantResource;
use App\Http\Resources\UserResource;
use App\Models\Plan;
use App\Services\SignupService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class SignupController extends Controller
{
    public function __construct(private SignupService $signups) {}

    public function plans(): AnonymousResourceCollection
    {
        return PlanResource::collection(
            Plan::query()->where('is_active', true)->orderBy('sort_order')->orderBy('id')->get()
        );
    }

    public function subdomain(SignupSubdomainRequest $request): JsonResponse
    {
        $subdomain = $request->validated('subdomain');
        $available = $this->signups->subdomainAvailable($subdomain);

        return response()->json([
            'subdomain' => $subdomain,
            'available' => $available,
            'message' => $available ? 'This subdomain is available.' : 'This subdomain is already taken.',
        ]);
    }

    public function store(SignupRequest $request): JsonResponse
    {
        $created = $this->signups->register(
            $request->safe()->except(['proof', 'password_confirmation']),
            $request->file('proof'),
        );

        return response()->json([
            'message' => 'Agency signup received. Your account is pending until the subscription is activated.',
            'data' => [
                'tenant' => new TenantResource($created['tenant']),
                'user' => new UserResource($created['user']),
                'subscription' => new SubscriptionResource($created['subscription']),
                'payment' => new PaymentResource($created['payment']),
            ],
        ], 201);
    }
}
