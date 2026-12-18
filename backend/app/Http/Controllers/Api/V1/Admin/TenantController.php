<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreTenantRequest;
use App\Http\Resources\TenantResource;
use App\Mail\AgencyWelcomeMail;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;

class TenantController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $tenants = Tenant::query()
            ->when($request->string('search')->toString(), function ($query, string $search) {
                $query->where(function ($inner) use ($search) {
                    $inner->where('name', 'like', "%{$search}%")
                        ->orWhere('subdomain', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%");
                });
            })
            ->when($request->string('status')->toString(), fn ($query, string $status) => $query->where('status', $status))
            ->latest('id')
            ->paginate(20);

        return TenantResource::collection($tenants);
    }

    public function store(StoreTenantRequest $request): JsonResponse
    {
        $tenant = Tenant::query()->create([
            ...$request->validated(),
            'status' => $request->validated('status') ?? Tenant::STATUS_PENDING,
        ]);

        $this->sendWelcomeMail($tenant);

        return (new TenantResource($tenant))
            ->response()
            ->setStatusCode(201);
    }

    public function show(Tenant $tenant): TenantResource
    {
        $tenant->load(['subscriptions.plan', 'payments']);

        return new TenantResource($tenant);
    }

    public function update(Request $request, Tenant $tenant): TenantResource
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:160'],
            'email' => ['nullable', 'email'],
            'phone' => ['nullable', 'string', 'max:32'],
            'status' => ['sometimes', Rule::in(['pending', 'active', 'suspended', 'expired', 'cancelled'])],
        ]);

        $tenant->update($data);

        return new TenantResource($tenant->fresh());
    }

    public function updateStatus(Request $request, Tenant $tenant): TenantResource
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['pending', 'active', 'suspended', 'expired', 'cancelled'])],
        ]);

        $tenant->update($data);

        return new TenantResource($tenant->fresh());
    }

    public function destroy(Tenant $tenant): JsonResponse
    {
        $tenant->delete();

        return response()->json(['message' => 'Tenant deleted.']);
    }

    private function sendWelcomeMail(Tenant $tenant): void
    {
        $owner = User::query()
            ->where('tenant_id', $tenant->id)
            ->where('role', User::ROLE_AGENCY_OWNER)
            ->orderBy('id')
            ->first();

        $to = $owner?->email ?: $tenant->email;

        if (! filled($to)) {
            return;
        }

        Mail::to($to)->send(new AgencyWelcomeMail($tenant));
    }
}
