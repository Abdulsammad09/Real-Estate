"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AreaRequestForm } from "@/components/panel/area-request-form";
import { metaGet, panelGet, panelSend } from "@/lib/panel-api";

type Option = { id: number; name: string; category?: string };
type Property = Record<string, unknown> & {
  id?: number;
  amenity_ids?: number[];
  amenities?: { id: number }[];
  property_type?: { category: string };
};

const steps = ["Listing", "Location", "Price and area", "Home details"];
const selectClass =
  "h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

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
      latitude: values.latitude === "" || values.latitude == null ? null : Number(values.latitude),
      longitude: values.longitude === "" || values.longitude == null ? null : Number(values.longitude),
      price: values.price === "" || values.price == null ? null : Number(values.price),
      price_negotiable: Boolean(values.price_negotiable),
      area_value: values.area_value === "" || values.area_value == null ? null : Number(values.area_value),
      area_unit: values.area_unit || null,
      bedrooms: isPlot || values.bedrooms == null || values.bedrooms === "" ? null : Number(values.bedrooms),
      bathrooms: isPlot || values.bathrooms == null || values.bathrooms === "" ? null : Number(values.bathrooms),
      floors: isPlot || values.floors == null || values.floors === "" ? null : Number(values.floors),
      floor_number: isPlot || values.floor_number == null || values.floor_number === "" ? null : Number(values.floor_number),
      plot_length: !isPlot || values.plot_length == null || values.plot_length === "" ? null : Number(values.plot_length),
      plot_width: !isPlot || values.plot_width == null || values.plot_width === "" ? null : Number(values.plot_width),
      is_corner_plot: isPlot ? Boolean(values.is_corner_plot) : null,
      has_boundary_wall: isPlot ? Boolean(values.has_boundary_wall) : null,
      furnished: isPlot ? null : values.furnished || null,
      possession: values.possession || null,
      agent_id: values.agent_id ? Number(values.agent_id) : null,
      amenity_ids: values.amenity_ids ?? [],
      video_url: values.video_url || null,
      is_featured: Boolean(values.is_featured),
      featured_starts_at: values.featured_starts_at || null,
      featured_ends_at: values.featured_ends_at || null,
      down_payment: values.down_payment === "" || values.down_payment == null ? null : Number(values.down_payment),
      installment_amount: values.installment_amount === "" || values.installment_amount == null ? null : Number(values.installment_amount),
      installment_count: values.installment_count === "" || values.installment_count == null ? null : Number(values.installment_count),
      commission_amount: values.commission_amount === "" || values.commission_amount == null ? null : Number(values.commission_amount),
      commission_note: values.commission_note || null,
      documents: {
        allotment: Boolean((values.documents as Record<string, boolean> | undefined)?.allotment),
        transfer: Boolean((values.documents as Record<string, boolean> | undefined)?.transfer),
        registry: Boolean((values.documents as Record<string, boolean> | undefined)?.registry),
        possession_letter: Boolean((values.documents as Record<string, boolean> | undefined)?.possession_letter),
        noc: Boolean((values.documents as Record<string, boolean> | undefined)?.noc),
      },
      status: publish ? "published" : "draft",
    };

    if (body.address && body.price != null && body.area_value != null && body.area_unit) {
      const check = await panelSend("properties/duplicate-check", "POST", {
        address: body.address,
        price: body.price,
        area_value: body.area_value,
        area_unit: body.area_unit,
        ignore_id: propertyId ? Number(propertyId) : null,
      });
      const checkPayload = await check.json();
      if (check.ok && Array.isArray(checkPayload.data) && checkPayload.data.length > 0) {
        const names = checkPayload.data.map((row: { title: string; reference_code: string }) => `${row.reference_code} ${row.title}`).join(", ");
        setError(`Possible duplicate listing: ${names}. Change the address, price, or area, or save again after reviewing.`);
        if (!window.confirm(`Possible duplicate listing: ${names}. Save anyway?`)) {
          return;
        }
        setError("");
      }
    }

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
    <form className="flex flex-col gap-6 rounded-2xl border bg-card p-5 shadow-sm sm:p-6" onSubmit={onSubmit}>
      <div className="grid gap-2 sm:grid-cols-4">
        {steps.map((label, index) => (
          <button
            key={label}
            type="button"
            className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
              index === step
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
            onClick={() => setStep(index)}
          >
            <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${index === step ? "bg-primary-foreground/15" : "bg-background"}`}>
              {index + 1}
            </span>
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
            <div className="flex gap-2">
              <button
                type="button"
                className={`h-9 rounded-lg px-4 text-sm ${values.purpose === "sale" ? "bg-primary text-primary-foreground" : "border bg-background"}`}
                onClick={() => setField("purpose", "sale")}
              >
                For sale
              </button>
              <button
                type="button"
                className={`h-9 rounded-lg px-4 text-sm ${values.purpose === "rent" ? "bg-primary text-primary-foreground" : "border bg-background"}`}
                onClick={() => setField("purpose", "rent")}
              >
                For rent
              </button>
            </div>
          </Field>
          <Field label="Property type">
            <select className={selectClass} value={String(values.property_type_id ?? "")} onChange={(event) => setField("property_type_id", event.target.value)} required>
              <option value="">Select</option>
              {types.map((type) => (
                <option key={type.id} value={type.id}>{type.name}</option>
              ))}
            </select>
          </Field>
          {role === "agency_owner" ? (
            <Field label="Agent">
              <select className={selectClass} value={String(values.agent_id ?? "")} onChange={(event) => setField("agent_id", event.target.value)}>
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
              className={selectClass}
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
            <select className={selectClass} value={String(values.area_id ?? "")} onChange={(event) => setField("area_id", event.target.value)}>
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
          <Field label="Latitude">
            <Input
              type="number"
              step="any"
              value={String(values.latitude ?? "")}
              onChange={(event) => setField("latitude", event.target.value)}
            />
          </Field>
          <Field label="Longitude">
            <Input
              type="number"
              step="any"
              value={String(values.longitude ?? "")}
              onChange={(event) => setField("longitude", event.target.value)}
            />
          </Field>
          <div className="md:col-span-2">
            <AreaRequestForm cityId={String(values.city_id ?? "")} />
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Price (PKR)">
            <Input type="number" value={String(values.price ?? "")} onChange={(event) => setField("price", event.target.value)} />
          </Field>
          <label className="flex h-9 items-center gap-2 self-end rounded-lg border bg-muted/30 px-3 text-sm">
            <input type="checkbox" checked={Boolean(values.price_negotiable)} onChange={(event) => setField("price_negotiable", event.target.checked)} />
            Price negotiable
          </label>
          <Field label="Area value">
            <Input type="number" value={String(values.area_value ?? "")} onChange={(event) => setField("area_value", event.target.value)} />
          </Field>
          <Field label="Area unit">
            <select className={selectClass} value={String(values.area_unit ?? "marla")} onChange={(event) => setField("area_unit", event.target.value)}>
              <option value="marla">Marla</option>
              <option value="kanal">Kanal</option>
              <option value="sqft">Sq ft</option>
              <option value="sqyd">Sq yd</option>
            </select>
          </Field>
          <Field label="Down payment (PKR)">
            <Input type="number" value={String(values.down_payment ?? "")} onChange={(event) => setField("down_payment", event.target.value)} />
          </Field>
          <Field label="Installment amount (PKR)">
            <Input type="number" value={String(values.installment_amount ?? "")} onChange={(event) => setField("installment_amount", event.target.value)} />
          </Field>
          <Field label="Number of installments">
            <Input type="number" value={String(values.installment_count ?? "")} onChange={(event) => setField("installment_count", event.target.value)} />
          </Field>
          <Field label="Commission (PKR)">
            <Input type="number" value={String(values.commission_amount ?? "")} onChange={(event) => setField("commission_amount", event.target.value)} />
          </Field>
          <Field label="Commission note">
            <Input value={String(values.commission_note ?? "")} onChange={(event) => setField("commission_note", event.target.value)} />
          </Field>
          <label className="flex h-9 items-center gap-2 self-end rounded-lg border bg-muted/30 px-3 text-sm">
            <input type="checkbox" checked={Boolean(values.is_featured)} onChange={(event) => setField("is_featured", event.target.checked)} />
            Featured listing
          </label>
          <Field label="Featured from">
            <Input type="datetime-local" value={String(values.featured_starts_at ?? "").slice(0, 16)} onChange={(event) => setField("featured_starts_at", event.target.value)} />
          </Field>
          <Field label="Featured until">
            <Input type="datetime-local" value={String(values.featured_ends_at ?? "").slice(0, 16)} onChange={(event) => setField("featured_ends_at", event.target.value)} />
          </Field>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="flex flex-col gap-5">
          {isPlot ? (
            <div className="grid gap-4 md:grid-cols-2">
              <p className="rounded-xl bg-muted/50 px-4 py-3 text-sm text-muted-foreground md:col-span-2">Plot and land listings use size, dimensions, corner, and boundary wall. Beds, baths, and floor number stay hidden.</p>
              <Field label="Plot length (ft)">
                <Input type="number" value={String(values.plot_length ?? "")} onChange={(event) => setField("plot_length", event.target.value)} />
              </Field>
              <Field label="Plot width (ft)">
                <Input type="number" value={String(values.plot_width ?? "")} onChange={(event) => setField("plot_width", event.target.value)} />
              </Field>
              <label className="flex h-9 items-center gap-2 rounded-lg border bg-muted/30 px-3 text-sm">
                <input type="checkbox" checked={Boolean(values.is_corner_plot)} onChange={(event) => setField("is_corner_plot", event.target.checked)} />
                Corner plot
              </label>
              <label className="flex h-9 items-center gap-2 rounded-lg border bg-muted/30 px-3 text-sm">
                <input type="checkbox" checked={Boolean(values.has_boundary_wall)} onChange={(event) => setField("has_boundary_wall", event.target.checked)} />
                Boundary wall
              </label>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Bedrooms">
                <Input type="number" value={String(values.bedrooms ?? "")} onChange={(event) => setField("bedrooms", event.target.value)} />
              </Field>
              <Field label="Bathrooms">
                <Input type="number" value={String(values.bathrooms ?? "")} onChange={(event) => setField("bathrooms", event.target.value)} />
              </Field>
              <Field label="Floors">
                <Input type="number" value={String(values.floors ?? "")} onChange={(event) => setField("floors", event.target.value)} />
              </Field>
              <Field label="Floor number">
                <Input type="number" min={0} value={String(values.floor_number ?? "")} onChange={(event) => setField("floor_number", event.target.value)} />
              </Field>
              <Field label="Furnished">
                <select className={selectClass} value={String(values.furnished ?? "")} onChange={(event) => setField("furnished", event.target.value)}>
                  <option value="">Select</option>
                  <option value="none">None</option>
                  <option value="semi">Semi</option>
                  <option value="full">Full</option>
                </select>
              </Field>
            </div>
          )}
          <div>
            <p className="mb-3 text-sm font-medium">Amenities</p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {amenities.map((amenity) => {
                const selected = (values.amenity_ids ?? []).includes(amenity.id);
                return (
                  <label
                    key={amenity.id}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                      selected ? "border-primary bg-primary/5" : "bg-background hover:bg-muted/40"
                    }`}
                  >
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
          </div>
          <div>
            <p className="mb-3 text-sm font-medium">Document checklist</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                ["allotment", "Allotment letter"],
                ["transfer", "Transfer letter"],
                ["registry", "Registry"],
                ["possession_letter", "Possession letter"],
                ["noc", "NOC"],
              ].map(([key, label]) => {
                const documents = (values.documents as Record<string, boolean> | undefined) ?? {};
                return (
                  <label key={key} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
                    <input
                      type="checkbox"
                      checked={Boolean(documents[key])}
                      onChange={(event) => setField("documents", { ...documents, [key]: event.target.checked })}
                    />
                    {label}
                  </label>
                );
              })}
            </div>
          </div>
          <Field label="YouTube video URL">
            <Input value={String(values.video_url ?? "")} onChange={(event) => setField("video_url", event.target.value)} placeholder="https://www.youtube.com/watch?v=" />
          </Field>
          <p className="rounded-xl bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
            {propertyId ? "Photos and an uploaded video are managed below this form. Set a cover image so the listing card shows the right photo." : "Save the draft first, then add photos and a video on the next screen."}
          </p>
        </div>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex flex-wrap gap-2 border-t pt-4">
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
