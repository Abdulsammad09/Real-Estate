<?php

namespace App\Services;

use App\Mail\AgentInviteMail;
use App\Models\AgentInvite;
use App\Models\Tenant;
use App\Models\User;
use App\Support\PakistaniPhone;
use App\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AgentInviteService
{
    public function __construct(
        private TenantContext $tenantContext,
        private PlanLimitService $planLimits,
    ) {}

    public function invite(array $data): User
    {
        $tenant = $this->tenant();

        if (! $this->planLimits->canAddAgent($tenant)) {
            throw ValidationException::withMessages([
                'email' => [$this->planLimits->agentLimitMessage($tenant)],
            ]);
        }

        if (User::query()->where('email', $data['email'])->exists()) {
            throw ValidationException::withMessages([
                'email' => ['This email is already used by another account.'],
            ]);
        }

        $plainToken = Str::random(64);

        $user = DB::transaction(function () use ($tenant, $data, $plainToken) {
            $user = User::query()->create([
                'tenant_id' => $tenant->id,
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => PakistaniPhone::normalize($data['phone'] ?? null, 'phone'),
                'password' => null,
                'role' => User::ROLE_AGENT,
                'status' => User::STATUS_INVITED,
            ]);

            AgentInvite::query()->create([
                'tenant_id' => $tenant->id,
                'user_id' => $user->id,
                'token' => hash('sha256', $plainToken),
                'expires_at' => now()->addDays(7),
            ]);

            return $user;
        });

        Mail::to($user->email)->send(new AgentInviteMail($user, $tenant, $plainToken));

        return $user;
    }

    public function resend(User $agent): User
    {
        $tenant = $this->tenant();
        $this->assertTeamAgent($tenant, $agent);

        if ($agent->status !== User::STATUS_INVITED) {
            throw ValidationException::withMessages([
                'agent' => ['Only invited agents can receive a new invitation.'],
            ]);
        }

        $plainToken = Str::random(64);

        AgentInvite::query()
            ->where('user_id', $agent->id)
            ->whereNull('accepted_at')
            ->update(['accepted_at' => now()]);

        AgentInvite::query()->create([
            'tenant_id' => $tenant->id,
            'user_id' => $agent->id,
            'token' => hash('sha256', $plainToken),
            'expires_at' => now()->addDays(7),
        ]);

        Mail::to($agent->email)->send(new AgentInviteMail($agent, $tenant, $plainToken));

        return $agent;
    }

    public function updateStatus(User $agent, string $status): User
    {
        $tenant = $this->tenant();
        $this->assertTeamAgent($tenant, $agent);

        if ($agent->status === User::STATUS_INVITED) {
            throw ValidationException::withMessages([
                'status' => ['The agent must accept the invitation before the account can be activated or deactivated.'],
            ]);
        }

        if ($status === User::STATUS_ACTIVE && $agent->status !== User::STATUS_ACTIVE && ! $this->planLimits->canAddAgent($tenant)) {
            throw ValidationException::withMessages([
                'status' => [$this->planLimits->agentLimitMessage($tenant)],
            ]);
        }

        $agent->status = $status;
        $agent->save();

        if ($status === User::STATUS_INACTIVE) {
            $agent->tokens()->delete();
        }

        return $agent->fresh();
    }

    public function accept(string $email, string $token, string $password): User
    {
        $tenant = $this->tenant();
        $user = User::query()->where('email', $email)->first();

        if (! $user || (int) $user->tenant_id !== (int) $tenant->id || $user->role !== User::ROLE_AGENT) {
            throw ValidationException::withMessages([
                'token' => ['This invitation is invalid or has expired.'],
            ]);
        }

        $invite = AgentInvite::query()
            ->where('user_id', $user->id)
            ->where('token', hash('sha256', $token))
            ->whereNull('accepted_at')
            ->first();

        if (! $invite || ! $invite->isOpen()) {
            throw ValidationException::withMessages([
                'token' => ['This invitation is invalid or has expired.'],
            ]);
        }

        return DB::transaction(function () use ($user, $invite, $password) {
            $user->forceFill([
                'password' => Hash::make($password),
                'status' => User::STATUS_ACTIVE,
                'email_verified_at' => now(),
            ])->save();

            $invite->accepted_at = now();
            $invite->save();

            return $user->fresh();
        });
    }

    private function assertTeamAgent(Tenant $tenant, User $agent): void
    {
        if ((int) $agent->tenant_id !== (int) $tenant->id || $agent->role !== User::ROLE_AGENT) {
            abort(404, 'Agent not found.');
        }
    }

    private function tenant(): Tenant
    {
        $tenant = $this->tenantContext->get();
        abort_if($tenant === null, 404, 'Website not found');

        return $tenant;
    }
}
