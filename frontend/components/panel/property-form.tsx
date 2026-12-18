"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { metaGet, panelGet, panelSend } from "@/lib/panel-api";

type Option = { id: number; name: string; category?: string };
type Property = Record<string, unknown> & {
  id?: number;
  amenity_ids?: number[];
  amenities?: { id: number }[];
  property_type?: { category: string };
};

const steps = ["Basic", "Location", "Price and area", "Features"];

export function PropertyForm({ propertyId }: { propertyId?: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [types, setTypes] = useState<Option[]>([]);
  const [cities, setCities] = useState<Option[]>([]);
  const [areas, setAreas] = useState<Option[]>([]);
  const [amenities, setAmenities] = useState<Option[]>([]);
  const [agents, setAgents] = useState<Option[]>([]);
  const [role, setRole] = useState<string | null>(null);
  const [values, setValues] = useState<Property>({
    purpose: "sale",
    area_unit: "marla",
    status: "draft",
  });

  useEffect(() => {
    Promise.all([
      metaGet<Option[]>("property-types"),
      metaGet<Option[]>("cities"),
      metaGet<Option[]>("amenities"),
      fetch("/api/auth/me").then((response) => response.json()),
    ]).then(async ([typeRows, cityRows, amenityRows, mePayload]) => {
      setTypes(typeRows);
      setCities(cityRows);
      setAmenities(amenityRows);
      const nextRole = mePayload.data?.role ?? mePayload.role ?? null;
      setRole(nextRole);
      if (nextRole === "agency_owner") {
        setAgents(await panelGet<Option[]>("agents"));
      }
    });
  }, []);

  useEffect(() => {
    if (!propertyId) {
      return;
    }
    panelGet<Property>(`properties/${propertyId}`).then((property) => {
      setValues({
        ...property,
        amenity_ids: property.amenities?.map((item) => item.id) ?? [],
      });
      if (property.city_id) {
        metaGet<Option[]>(`cities/${property.city_id}/areas`).then(setAreas);
      }
    });
  }, [propertyId]);

  const selectedType = types.find((type) => type.id === Number(values.property_type_id));
  const isPlot = selectedType?.category === "plot" || values.property_type?.category === "plot";

  function setField(name: string, value: unknown) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function save(publish: boolean) {
    setError("");
    const body = {
      title: values.title,
      description: values.description || null,
      purpose: values.purpose,
      property_type_id: Number(values.property_type_id),
      city_id: values.city_id ? Number(values.city_id) : null,
      area_id: values.area_id ? Number(values.area_id) : null,
      address: values.address || null,
      price: values.price === "" || values.price == null ? null : Number(values.price),
      price_negotiable: Boolean(values.price_negotiable),
      area_value: values.area_value === "" || values.area_value == null ? null : Number(values.area_value),
      area_unit: values.area_unit || null,
      bedrooms: isPlot || values.bedrooms == null || values.bedrooms === "" ? null : Number(values.bedrooms),
      bathrooms: isPlot || values.bathrooms == null || values.bathrooms === "" ? null : Number(values.bathrooms),
      floors: isPlot || values.floors == null || values.floors === "" ? null : Number(values.floors),
      furnished: isPlot ? null : values.furnished || null,
      possession: values.possession || null,
      agent_id: values.agent_id ? Number(values.agent_id) : null,
      amenity_ids: values.amenity_ids ?? [],
      status: publish ? "published" : "draft",
    };

    const response = propertyId
      ? await panelSend(`properties/${propertyId}`, "PUT", body)
      : await panelSend("properties", "POST", body);
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? Object.values(payload.errors ?? {}).flat().join(" ") ?? "Could not save the property.");
      return;
    }

    const id = propertyId ?? payload.data.id;
    if (publish && propertyId) {
      const statusResponse = await panelSend(`properties/${id}/status`, "PATCH", { status: "published" });
      const statusPayload = await statusResponse.json();
      if (!statusResponse.ok) {
        setError(statusPayload.message ?? "Could not publish the property.");
        return;
      }
    }

    router.push(propertyId ? "/panel/properties" : `/panel/properties/${id}`);
    router.refresh();
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (step < steps.length - 1) {
      setStep(step + 1);
      return;
    }
    save(false);
  }

  return (
    <form className="flex flex-col gap-6" onSubmit={onSubmit}>
      <div className="flex flex-wrap gap-2">
        {steps.map((label, index) => (
          <button
            key={label}
            type="button"
            className={`rounded-full px-3 py-1 text-sm ${index === step ? "bg-primary text-primary-foreground" : "bg-muted"}`}
            onClick={() => setStep(index)}
          >
            {label}
          </button>
        ))}
      </div>

      {step === 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Title">
            <Input value={String(values.title ?? "")} onChange={(event) => setField("title", event.target.value)} required />
          </Field>
          <Field label="Purpose">
            <select className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" value={String(values.purpose ?? "sale")} onChange={(event) => setField("purpose", event.target.value)}>
              <option value="sale">Sale</option>
              <option value="rent">Rent</option>
            </select>
          </Field>
          <Field label="Property type">
            <select className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" value={String(values.property_type_id ?? "")} onChange={(event) => setField("property_type_id", event.target.value)} required>
              <option value="">Select</option>
              {types.map((type) => (
                <option key={type.id} value={type.id}>{type.name}</option>
              ))}
            </select>
          </Field>
          {role === "agency_owner" ? (
            <Field label="Agent">
              <select className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" value={String(values.agent_id ?? "")} onChange={(event) => setField("agent_id", event.target.value)}>
                <option value="">Assign later</option>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>{agent.name}</option>
                ))}
              </select>
            </Field>
          ) : null}
          <div className="md:col-span-2">
            <Field label="Description">
              <Textarea value={String(values.description ?? "")} onChange={(event) => setField("description", event.target.value)} />
            </Field>
          </div>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="City">
            <select
              className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm"
              value={String(values.city_id ?? "")}
              onChange={(event) => {
                setField("city_id", event.target.value);
                setField("area_id", "");
                if (event.target.value) {
                  metaGet<Option[]>(`cities/${event.target.value}/areas`).then(setAreas);
                }
              }}
            >
              <option value="">Select</option>
              {cities.map((city) => (
                <option key={city.id} value={city.id}>{city.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Area">
            <select className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" value={String(values.area_id ?? "")} onChange={(event) => setField("area_id", event.target.value)}>
              <option value="">Select</option>
              {areas.map((area) => (
                <option key={area.id} value={area.id}>{area.name}</option>
              ))}
            </select>
          </Field>
          <div className="md:col-span-2">
            <Field label="Address">
              <Input value={String(values.address ?? "")} onChange={(event) => setField("address", event.target.value)} />
            </Field>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Price (PKR)">
            <Input type="number" value={String(values.price ?? "")} onChange={(event) => setField("price", event.target.value)} />
          </Field>
          <label className="flex items-center gap-2 self-end text-sm">
            <input type="checkbox" checked={Boolean(values.price_negotiable)} onChange={(event) => setField("price_negotiable", event.target.checked)} />
            Price negotiable
          </label>
          <Field label="Area value">
            <Input type="number" value={String(values.area_value ?? "")} onChange={(event) => setField("area_value", event.target.value)} />
          </Field>
          <Field label="Area unit">
            <select className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" value={String(values.area_unit ?? "marla")} onChange={(event) => setField("area_unit", event.target.value)}>
              <option value="marla">Marla</option>
              <option value="kanal">Kanal</option>
              <option value="sqft">Sq ft</option>
              <option value="sqyd">Sq yd</option>
            </select>
          </Field>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="flex flex-col gap-4">
          {isPlot ? (
            <p className="text-sm text-muted-foreground">Beds, baths, floors, and furnished stay hidden for plots.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-4">
              <Field label="Bedrooms">
                <Input type="number" value={String(values.bedrooms ?? "")} onChange={(event) => setField("bedrooms", event.target.value)} />
              </Field>
              <Field label="Bathrooms">
                <Input type="number" value={String(values.bathrooms ?? "")} onChange={(event) => setField("bathrooms", event.target.value)} />
              </Field>
              <Field label="Floors">
                <Input type="number" value={String(values.floors ?? "")} onChange={(event) => setField("floors", event.target.value)} />
              </Field>
              <Field label="Furnished">
                <select className="h-9 rounded-lg border border-input bg-transparent px-3 text-sm" value={String(values.furnished ?? "")} onChange={(event) => setField("furnished", event.target.value)}>
                  <option value="">Select</option>
                  <option value="none">None</option>
                  <option value="semi">Semi</option>
                  <option value="full">Full</option>
                </select>
              </Field>
            </div>
          )}
          <div className="grid gap-2 md:grid-cols-3">
            {amenities.map((amenity) => {
              const selected = (values.amenity_ids ?? []).includes(amenity.id);
              return (
                <label key={amenity.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={(event) => {
                      const current = values.amenity_ids ?? [];
                      setField("amenity_ids", event.target.checked ? [...current, amenity.id] : current.filter((id) => id !== amenity.id));
                    }}
                  />
                  {amenity.name}
                </label>
              );
            })}
          </div>
          <p className="text-sm text-muted-foreground">
            {propertyId ? "Manage images below after you save." : "Save the draft first, then add images on the edit screen."}
          </p>
        </div>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        {step > 0 ? <Button type="button" variant="outline" onClick={() => setStep(step - 1)}>Back</Button> : null}
        <Button type="submit">{step < steps.length - 1 ? "Next" : "Save draft"}</Button>
        <Button type="button" variant="secondary" onClick={() => save(true)}>Publish</Button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
