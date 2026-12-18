"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const steps = ["Agency", "Colors", "Contact", "Website"];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [primary, setPrimary] = useState("#1F3A34");
  const [secondary, setSecondary] = useState("#8A4B32");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [subdomain, setSubdomain] = useState("");

  useEffect(() => {
    fetch("/api/panel/settings")
      .then((response) => response.json())
      .then((payload) => {
        const data = payload.data;
        if (!data) return;
        setName(data.name ?? "");
        setPrimary(data.primary_color ?? "#1F3A34");
        setSecondary(data.secondary_color ?? "#8A4B32");
        setPhone(data.phone ?? "");
        setWhatsapp(data.whatsapp ?? "");
        setSubdomain(data.subdomain ?? "");
        if (data.onboarding_completed_at) {
          router.replace("/panel");
        }
      });
  }, [router]);

  async function finish(event: FormEvent) {
    event.preventDefault();
    if (step < steps.length - 1) {
      setStep(step + 1);
      return;
    }

    const profile = new FormData();
    profile.set("name", name);
    profile.set("primary_color", primary);
    profile.set("secondary_color", secondary);
    profile.set("phone", phone);
    profile.set("whatsapp", whatsapp);

    const saved = await fetch("/api/panel/settings", { method: "POST", body: profile });
    const savedPayload = await saved.json();
    if (!saved.ok) {
      setError(savedPayload.message ?? "Could not save agency details.");
      return;
    }

    const domain = await fetch("/api/panel/settings/subdomain", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subdomain }),
    });
    const domainPayload = await domain.json();
    if (!domain.ok) {
      setError(domainPayload.errors?.subdomain?.[0] ?? "Could not save the subdomain.");
      return;
    }

    const complete = await fetch("/api/panel/settings/onboarding/complete", { method: "POST" });
    if (!complete.ok) {
      setError("Could not finish onboarding.");
      return;
    }
    router.push("/panel");
    router.refresh();
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <div>
        <p className="text-sm text-muted-foreground">Step {step + 1} of {steps.length}</p>
        <h1 className="text-2xl font-semibold">Set up the agency website</h1>
      </div>
      <form className="flex flex-col gap-4 rounded-xl bg-background p-4 ring-1 ring-foreground/10" onSubmit={finish}>
        {step === 0 ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Agency name</Label>
            <Input id="name" value={name} onChange={(event) => setName(event.target.value)} required />
          </div>
        ) : null}
        {step === 1 ? (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="primary">Primary color</Label>
              <Input id="primary" value={primary} onChange={(event) => setPrimary(event.target.value)} required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="secondary">Secondary color</Label>
              <Input id="secondary" value={secondary} onChange={(event) => setSecondary(event.target.value)} required />
            </div>
          </div>
        ) : null}
        {step === 2 ? (
          <div className="grid gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" value={phone} onChange={(event) => setPhone(event.target.value)} required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="whatsapp">WhatsApp</Label>
              <Input id="whatsapp" value={whatsapp} onChange={(event) => setWhatsapp(event.target.value)} required />
            </div>
          </div>
        ) : null}
        {step === 3 ? (
          <div className="flex flex-col gap-2">
            <Label htmlFor="subdomain">Subdomain</Label>
            <Input id="subdomain" value={subdomain} onChange={(event) => setSubdomain(event.target.value)} required />
            <p className="text-sm text-muted-foreground">Buyers will use this address once host routing is live.</p>
          </div>
        ) : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <div className="flex gap-2">
          {step > 0 ? <Button type="button" variant="outline" onClick={() => setStep(step - 1)}>Back</Button> : null}
          <Button type="submit">{step < steps.length - 1 ? "Next" : "Finish"}</Button>
        </div>
      </form>
    </div>
  );
}
