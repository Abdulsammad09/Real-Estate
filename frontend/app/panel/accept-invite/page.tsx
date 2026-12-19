"use client";

import { FormEvent, Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { agencyHost } from "@/lib/hosts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function AcceptInviteForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const subdomain = String(form.get("subdomain") ?? "").trim().toLowerCase();
    const tenantHost = agencyHost(subdomain);
    const response = await fetch("/api/auth/accept-invite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        token: form.get("token"),
        password: form.get("password"),
        password_confirmation: form.get("password_confirmation"),
        tenant_host: tenantHost,
      }),
    });
    const payload = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(payload.message ?? Object.values(payload.errors ?? {}).flat().join(" ") ?? "Could not accept the invitation.");
      return;
    }
    router.push("/panel/login");
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Set your password</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-4" onSubmit={onSubmit}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" defaultValue={params.get("email") ?? ""} required />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="token">Invitation token</Label>
            <Input id="token" name="token" defaultValue={params.get("token") ?? ""} required />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="subdomain">Agency subdomain</Label>
            <Input id="subdomain" name="subdomain" defaultValue={params.get("subdomain") ?? "alpha"} required />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" required />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password_confirmation">Confirm password</Label>
            <Input id="password_confirmation" name="password_confirmation" type="password" required />
          </div>
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" disabled={pending}>{pending ? "Saving..." : "Save password"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default function AcceptInvitePage() {
  return (
    <div className="flex min-h-full items-center justify-center p-6">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading invitation...</p>}>
        <AcceptInviteForm />
      </Suspense>
    </div>
  );
}
