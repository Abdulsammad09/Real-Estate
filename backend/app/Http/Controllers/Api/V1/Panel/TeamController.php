<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Panel\InviteAgentRequest;
use App\Http\Requests\Panel\UpdateAgentStatusRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\AgentInviteService;
use App\Support\TenantContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class TeamController extends Controller
{
    public function __construct(private AgentInviteService $invites) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $agents = User::query()
            ->where('tenant_id', app(TenantContext::class)->id())
            ->where('role', User::ROLE_AGENT)
            ->orderBy('name')
            ->get();

        return UserResource::collection($agents);
    }

    public function store(InviteAgentRequest $request): JsonResponse
    {
        $agent = $this->invites->invite($request->validated());

        return (new UserResource($agent))->response()->setStatusCode(201);
    }

    public function resend(Request $request, User $agent): UserResource
    {
        return new UserResource($this->invites->resend($agent));
    }

    public function updateStatus(UpdateAgentStatusRequest $request, User $agent): UserResource
    {
        return new UserResource($this->invites->updateStatus($agent, $request->validated('status')));
    }
}
