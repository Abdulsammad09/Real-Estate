<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\AcceptInviteRequest;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Services\AgentInviteService;
use App\Support\TenantHostResolver;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function __construct(private TenantHostResolver $hosts) {}

    public function login(LoginRequest $request): JsonResponse
    {
        $this->ensureIsNotRateLimited($request);

        $user = User::query()->where('email', $request->string('email'))->first();

        if (! $user || ! $user->password || ! Hash::check($request->string('password'), $user->password)) {
            RateLimiter::hit($this->throttleKey($request));

            throw ValidationException::withMessages([
                'email' => ['These credentials do not match our records.'],
            ]);
        }

        if (! $user->isActive()) {
            throw ValidationException::withMessages([
                'email' => ['Your account is inactive.'],
            ]);
        }

        $host = $this->hosts->hostFrom($request->header('X-Tenant-Host'), $request->getHost());

        if ($user->isSuperAdmin()) {
            if (! $this->hosts->isAdminHost($host) && ! $this->hosts->isMainHost($host)) {
                RateLimiter::hit($this->throttleKey($request));

                throw ValidationException::withMessages([
                    'email' => ['These credentials do not match our records.'],
                ]);
            }
        } else {
            $tenant = $this->hosts->findTenant($host);
            $onSharedLogin = $this->hosts->isMainHost($host) || $this->hosts->isApiHost($host);

            if ($tenant && $user->tenant_id !== $tenant->id) {
                RateLimiter::hit($this->throttleKey($request));

                throw ValidationException::withMessages([
                    'email' => ['These credentials do not match our records.'],
                ]);
            }

            if (! $tenant && ! $onSharedLogin) {
                RateLimiter::hit($this->throttleKey($request));

                throw ValidationException::withMessages([
                    'email' => ['These credentials do not match our records.'],
                ]);
            }

            if (! $tenant && $user->tenant_id === null) {
                RateLimiter::hit($this->throttleKey($request));

                throw ValidationException::withMessages([
                    'email' => ['These credentials do not match our records.'],
                ]);
            }
        }

        RateLimiter::clear($this->throttleKey($request));

        $user->forceFill(['last_login_at' => now()])->save();
        $token = $user->createToken('panel')->plainTextToken;

        return response()->json([
            'token' => $token,
            'user' => new UserResource($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json(['message' => 'Logged out.']);
    }

    public function me(Request $request): UserResource
    {
        return new UserResource($request->user());
    }

    public function forgotPassword(ForgotPasswordRequest $request): JsonResponse
    {
        Password::sendResetLink($request->only('email'));

        return response()->json([
            'message' => 'If that email is registered, a reset link has been sent.',
        ]);
    }

    public function acceptInvite(AcceptInviteRequest $request, AgentInviteService $invites): JsonResponse
    {
        $user = $invites->accept(
            $request->validated('email'),
            $request->validated('token'),
            $request->validated('password'),
        );

        return response()->json([
            'message' => 'Password has been set. You can now log in.',
            'user' => new UserResource($user),
        ]);
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function (User $user, string $password): void {
                $user->forceFill([
                    'password' => $password,
                    'remember_token' => Str::random(60),
                ])->save();

                event(new PasswordReset($user));
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => [__($status)],
            ]);
        }

        return response()->json(['message' => 'Password has been reset.']);
    }

    private function ensureIsNotRateLimited(LoginRequest $request): void
    {
        if (! RateLimiter::tooManyAttempts($this->throttleKey($request), 5)) {
            return;
        }

        throw ValidationException::withMessages([
            'email' => ['Too many login attempts. Please try again in a minute.'],
        ])->status(429);
    }

    private function throttleKey(LoginRequest $request): string
    {
        return Str::lower($request->string('email')).'|'.$request->ip();
    }
}
