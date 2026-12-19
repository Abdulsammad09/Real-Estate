"use client";

import { FormEvent, useEffect, useState } from "react";
import { adminSelectClass, AdminEmpty, AdminPageHeader, AdminPanel, AdminTableCard } from "@/components/admin/admin-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminGet, adminSend } from "@/lib/admin-api";

type City = { id: number; name: string };
type Area = { id: number; name: string; slug: string; is_active: boolean; city?: { name: string } };
type AreaRequest = {
  id: number;
  name: string;
  status: string;
  review_note: string | null;
  city?: { name: string };
};

export default function AreasPage() {
  const [cities, setCities] = useState<City[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [requests, setRequests] = useState<AreaRequest[]>([]);
  const [cityId, setCityId] = useState("");
  const [error, setError] = useState("");

  async function load(selected = cityId) {
    const [cityRows, areaRows, requestRows] = await Promise.all([
      adminGet<City[]>("cities"),
      adminGet<Area[]>(selected ? `areas?city_id=${selected}` : "areas"),
      adminGet<AreaRequest[]>("area-requests"),
    ]);
    setCities(cityRows);
    setAreas(areaRows);
    setRequests(requestRows);
  }

  useEffect(() => {
    load("").catch((reason: Error) => setError(reason.message));
  }, []);

  async function createArea(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const response = await adminSend("areas", "POST", {
      city_id: Number(form.get("city_id")),
      parent_id: form.get("parent_id") ? Number(form.get("parent_id")) : null,
      name: form.get("name"),
    });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not save the area.");
      return;
    }
    setError("");
    formElement.reset();
    await load();
  }

  async function review(id: number, status: "approved" | "rejected") {
    const reviewNote = status === "rejected" ? window.prompt("Reason for rejection") : null;
    if (status === "rejected" && !reviewNote) {
      return;
    }
    const response = await adminSend(`area-requests/${id}`, "PATCH", {
      status,
      review_note: reviewNote,
    });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not review the request.");
      return;
    }
    setError("");
    await load();
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Areas" description="Maintain the shared area catalogue and review agency requests." />
      <AdminPanel>
      <form className="grid gap-3 md:grid-cols-4" onSubmit={createArea}>
        <div className="flex flex-col gap-2">
          <Label htmlFor="city_id">City</Label>
          <select id="city_id" name="city_id" required className={adminSelectClass} defaultValue="">
            <option value="" disabled>
              Select
            </option>
            {cities.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="parent_id">Parent area</Label>
          <select id="parent_id" name="parent_id" className={adminSelectClass} defaultValue="">
            <option value="">None</option>
            {areas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Area name</Label>
          <Input id="name" name="name" required />
        </div>
        <div className="flex items-end">
          <Button type="submit">Add area</Button>
        </div>
      </form>
      </AdminPanel>
      <div className="flex items-center gap-3">
        <Label htmlFor="filter-city">Filter city</Label>
        <select
          id="filter-city"
          className={`${adminSelectClass} w-56`}
          value={cityId}
          onChange={(event) => {
            setCityId(event.target.value);
            load(event.target.value).catch((reason: Error) => setError(reason.message));
          }}
        >
          <option value="">All cities</option>
          {cities.map((city) => (
            <option key={city.id} value={city.id}>
              {city.name}
            </option>
          ))}
        </select>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <AdminTableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Area</TableHead>
            <TableHead>Slug</TableHead>
            <TableHead>City</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {areas.map((area) => (
            <TableRow key={area.id}>
              <TableCell className="font-medium">{area.name}</TableCell>
              <TableCell>{area.slug}</TableCell>
              <TableCell>{area.city?.name}</TableCell>
              <TableCell>
                <Badge variant={area.is_active ? "default" : "secondary"}>{area.is_active ? "Active" : "Inactive"}</Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {areas.length === 0 ? <AdminEmpty>No areas in this view.</AdminEmpty> : null}
      </AdminTableCard>
      <h2 className="text-lg font-semibold">Area requests</h2>
      <AdminTableCard>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Requested area</TableHead>
            <TableHead>City</TableHead>
            <TableHead>Status</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {requests.map((item) => (
            <TableRow key={item.id}>
              <TableCell>{item.name}</TableCell>
              <TableCell>{item.city?.name}</TableCell>
              <TableCell>{item.status}</TableCell>
              <TableCell className="flex gap-2">
                {item.status === "pending" ? (
                  <>
                    <Button size="sm" onClick={() => review(item.id, "approved")}>
                      Approve
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => review(item.id, "rejected")}>
                      Reject
                    </Button>
                  </>
                ) : (
                  item.review_note
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {requests.length === 0 ? <AdminEmpty>No area requests.</AdminEmpty> : null}
      </AdminTableCard>
    </div>
  );
}
