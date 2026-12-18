<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $allowed = [];
        foreach ($roles as $role) {
            foreach (explode(',', $role) as $part) {
                $part = trim($part);
                if ($part !== '') {
                    $allowed[] = $part;
                }
            }
        }

        $user = $request->user();
        if (! $user || ! in_array($user->role, $allowed, true)) {
            return response()->json(['message' => 'You are not allowed to do that.'], 403);
        }

        return $next($request);
    }
}
