"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { metaGet, panelSend } from "@/lib/panel-api";

type City = { id: number; name: string };

export function AreaRequestForm({ cityId }: { cityId?: string }) {
  const [cities, setCities] = useState<City[]>([]);
  const [selectedCity, setSelectedCity] = useState(cityId ?? "");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    metaGet<City[]>("cities").then(setCities).catch(() => setCities([]));
  }, []);

  useEffect(() => {
    if (cityId) {
      setSelectedCity(cityId);
    }
  }, [cityId]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    setMessage("");
    const form = new FormData(event.currentTarget);
    const response = await panelSend("area-requests", "POST", {
      city_id: Number(form.get("city_id")),
      name: String(form.get("name") ?? "").trim(),
    });
    const payload = await response.json().catch(() => ({}));
    setPending(false);
    if (!response.ok) {
      setError(payload.errors?.name?.[0] ?? payload.errors?.city_id?.[0] ?? payload.message ?? "Could not send the area request.");
      return;
    }
    setMessage("Area request sent. It will appear in the catalog after the platform admin approves it.");
    event.currentTarget.reset();
    if (cityId) {
      setSelectedCity(cityId);
    }
  }

  return (
    <form className="grid gap-3 rounded-xl border bg-background p-4" onSubmit={onSubmit}>
      <div>
        <p className="text-sm font-medium">Request a missing area</p>
        <p className="mt-1 text-sm text-muted-foreground">If the area is not in the list, send it for admin approval.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <label className="flex flex-col gap-2 text-sm">
          City
          <select
            name="city_id"
            required
            className="h-9 rounded-lg border border-input bg-background px-3 text-sm"
            value={selectedCity}
            onChange={(event) => setSelectedCity(event.target.value)}
          >
            <option value="">Select</option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>{city.name}</option>
            ))}
          </select>
        </label>
        <div className="flex flex-col gap-2">
          <Label htmlFor="area-request-name">Area name</Label>
          <Input id="area-request-name" name="name" required maxLength={120} />
        </div>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {message ? <p className="text-sm text-muted-foreground">{message}</p> : null}
      <Button type="submit" variant="outline" disabled={pending}>
        {pending ? "Sending..." : "Request area"}
      </Button>
    </form>
  );
}
