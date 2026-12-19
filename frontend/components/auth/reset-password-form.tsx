"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ResetPasswordForm({ loginHref }: { loginHref: string }) {
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const email = params.get("email") ?? "";
  const token = params.get("token") ?? "";

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        token,
        password: form.get("password"),
        password_confirmation: form.get("password_confirmation"),
      }),
    });
    const payload = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      setError(
        payload.errors?.email?.[0] ??
          payload.errors?.password?.[0] ??
          payload.errors?.token?.[0] ??
          payload.message ??
          "Could not reset the password.",
      );
      return;
    }
    setMessage(payload.message ?? "Password has been reset.");
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-muted/40 p-6">
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader>
          <CardTitle className="text-xl">Set a new password</CardTitle>
          <CardDescription>Use the link from the reset email. The new password must be at least 8 characters.</CardDescription>
        </CardHeader>
        <CardContent>
          {!token || !email ? (
            <p className="text-sm text-destructive">This reset link is missing the email or token.</p>
          ) : (
            <form className="flex flex-col gap-4" onSubmit={onSubmit}>
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" required defaultValue={email} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="password">New password</Label>
                <Input id="password" name="password" type="password" required minLength={8} />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="password_confirmation">Confirm password</Label>
                <Input id="password_confirmation" name="password_confirmation" type="password" required minLength={8} />
              </div>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
              <Button type="submit" className="w-full" disabled={pending || Boolean(message)}>
                {pending ? "Saving..." : "Reset password"}
              </Button>
            </form>
          )}
          <Link href={loginHref} className="mt-4 block text-center text-sm text-muted-foreground underline-offset-4 hover:underline">
            Back to login
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
