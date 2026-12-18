"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Settings = {
  name: string;
  subdomain: string;
  custom_domain: string | null;
  custom_domain_status: string | null;
  custom_domain_allowed: boolean;
  logo_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  address: string | null;
  about_text: string | null;
  facebook: string | null;
  instagram: string | null;
  onboarding_completed_at: string | null;
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);

  async function load() {
    const meResponse = await fetch("/api/auth/me");
    const mePayload = await meResponse.json();
    const role = mePayload.data?.role ?? mePayload.role;
    if (role && role !== "agency_owner") {
      setForbidden(true);
      setError("Only the agency owner can manage website settings.");
      return;
    }

    const response = await fetch("/api/panel/settings");
    const payload = await response.json();
    if (!response.ok) {
      if (response.status === 403) {
        setForbidden(true);
        setError("Only the agency owner can manage website settings.");
        return;
      }
      setError(payload.message ?? "Could not load settings.");
      return;
    }
    setSettings(payload.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const logo = form.get("logo");
    if (logo instanceof File && logo.size === 0) {
      form.delete("logo");
    }
    const response = await fetch("/api/panel/settings", { method: "POST", body: form });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not save settings.");
      return;
    }
    setError("");
    setMessage("Settings saved.");
    setSettings(payload.data);
  }

  async function saveSubdomain(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/panel/settings/subdomain", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subdomain: form.get("subdomain") }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.errors?.subdomain?.[0] ?? payload.message ?? "Could not update the subdomain.");
      return;
    }
    setError("");
    setMessage("Subdomain updated. This session now uses the new subdomain.");
    setSettings(payload.data);
  }

  async function requestDomain(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/panel/settings/custom-domain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ custom_domain: form.get("custom_domain") }),
    });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? payload.errors?.custom_domain?.[0] ?? "Could not save the domain.");
      return;
    }
    setError("");
    setMessage(`Point a CNAME for ${payload.dns.host} to ${payload.dns.value}.`);
    setSettings(payload.data);
  }

  async function verifyDomain() {
    const response = await fetch("/api/panel/settings/custom-domain/verify", { method: "POST" });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.errors?.custom_domain?.[0] ?? payload.message ?? "DNS is not ready yet.");
      return;
    }
    setError("");
    setMessage("Custom domain verified.");
    setSettings(payload.data);
  }

  if (forbidden) {
    return <p className="text-sm text-destructive">Only the agency owner can manage website settings.</p>;
  }

  if (!settings) {
    return <p className="text-sm text-muted-foreground">{error || "Loading settings..."}</p>;
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold">Website settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">These details appear on the agency website.</p>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}

      <form className="grid gap-4 rounded-xl bg-background p-4 ring-1 ring-foreground/10" onSubmit={saveProfile}>
        <Field label="Agency name" name="name" defaultValue={settings.name} required />
        <Field label="Email" name="email" type="email" defaultValue={settings.email ?? ""} />
        <Field label="Phone" name="phone" defaultValue={settings.phone ?? ""} />
        <Field label="WhatsApp" name="whatsapp" defaultValue={settings.whatsapp ?? ""} />
        <Field label="Address" name="address" defaultValue={settings.address ?? ""} />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Primary color" name="primary_color" defaultValue={settings.primary_color ?? "#1F3A34"} />
          <Field label="Secondary color" name="secondary_color" defaultValue={settings.secondary_color ?? "#8A4B32"} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="about_text">About</Label>
          <Textarea id="about_text" name="about_text" defaultValue={settings.about_text ?? ""} />
        </div>
        <Field label="Facebook" name="facebook" defaultValue={settings.facebook ?? ""} />
        <Field label="Instagram" name="instagram" defaultValue={settings.instagram ?? ""} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="logo">Logo</Label>
          <Input id="logo" name="logo" type="file" accept="image/*" />
          {settings.logo_url ? <p className="text-xs text-muted-foreground">A logo is already saved.</p> : null}
        </div>
        <Button type="submit">Save settings</Button>
      </form>

      <form className="grid gap-4 rounded-xl bg-background p-4 ring-1 ring-foreground/10" onSubmit={saveSubdomain}>
        <Field label="Subdomain" name="subdomain" defaultValue={settings.subdomain} required />
        <Button type="submit" variant="outline">Update subdomain</Button>
      </form>

      <form className="grid gap-4 rounded-xl bg-background p-4 ring-1 ring-foreground/10" onSubmit={requestDomain}>
        <Field label="Custom domain" name="custom_domain" defaultValue={settings.custom_domain ?? ""} />
        <p className="text-sm text-muted-foreground">
          Status: {settings.custom_domain_status ?? "not set"}. {settings.custom_domain_allowed ? "This plan allows a custom domain." : "This plan does not include a custom domain."}
        </p>
        <div className="flex gap-2">
          <Button type="submit" variant="outline">Request domain</Button>
          <Button type="button" variant="outline" onClick={verifyDomain}>Verify DNS</Button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, name, defaultValue, type = "text", required = false }: { label: string; name: string; defaultValue: string; type?: string; required?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} defaultValue={defaultValue} required={required} />
    </div>
  );
}
