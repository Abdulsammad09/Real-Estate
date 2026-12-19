"use client";

import { FormEvent, useEffect, useState } from "react";
import { adminSelectClass, AdminEmpty, AdminPageHeader, AdminPanel, AdminTableCard } from "@/components/admin/admin-page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { adminGet, adminSend } from "@/lib/admin-api";

export type MasterField = {
  name: string;
  label: string;
  type?: "text" | "number" | "select" | "checkbox";
  options?: { value: string; label: string }[];
  required?: boolean;
};

type Row = Record<string, unknown> & { id: number; is_active?: boolean };

export function MasterCrud({
  title,
  path,
  fields,
  columns,
}: {
  title: string;
  path: string;
  fields: MasterField[];
  columns: { key: string; label: string }[];
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");

  async function load() {
    setRows(await adminGet<Row[]>(path));
  }

  useEffect(() => {
    load().catch((reason: Error) => setError(reason.message));
  }, [path]);

  async function createRow(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const body: Record<string, unknown> = {};

    for (const field of fields) {
      if (field.type === "checkbox") {
        body[field.name] = form.get(field.name) === "on";
      } else if (field.type === "number") {
        body[field.name] = Number(form.get(field.name));
      } else {
        const value = String(form.get(field.name) ?? "");
        body[field.name] = value === "" ? null : value;
      }
    }

    const response = await adminSend(path, "POST", body);
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not save.");
      return;
    }
    setError("");
    formElement.reset();
    await load();
  }

  async function toggle(row: Row) {
    await adminSend(`${path}/${row.id}`, "PUT", { is_active: !row.is_active });
    await load();
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title={title} description="Add a record, then activate or deactivate it from the table." />
      <AdminPanel>
      <form className="grid gap-3 md:grid-cols-3" onSubmit={createRow}>
        {fields.map((field) => (
          <div key={field.name} className="flex flex-col gap-2">
            <Label htmlFor={field.name}>{field.label}</Label>
            {field.type === "select" ? (
              <select
                id={field.name}
                name={field.name}
                required={field.required !== false}
                className={adminSelectClass}
                defaultValue=""
              >
                <option value="" disabled>
                  Select
                </option>
                {field.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            ) : field.type === "checkbox" ? (
              <input id={field.name} name={field.name} type="checkbox" defaultChecked className="size-4" />
            ) : (
              <Input
                id={field.name}
                name={field.name}
                type={field.type === "number" ? "number" : "text"}
                required={field.required !== false && field.name !== "slug"}
              />
            )}
          </div>
        ))}
        <div className="flex items-end">
          <Button type="submit">Add</Button>
        </div>
      </form>
      </AdminPanel>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <AdminTableCard>
      <Table>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column.key}>{column.label}</TableHead>
            ))}
            <TableHead>Status</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.id}>
              {columns.map((column) => (
                <TableCell key={column.key}>{String(row[column.key] ?? "")}</TableCell>
              ))}
              <TableCell>
                <Badge variant={row.is_active ? "default" : "secondary"}>{row.is_active ? "Active" : "Inactive"}</Badge>
              </TableCell>
              <TableCell>
                <Button variant="outline" size="sm" onClick={() => toggle(row)}>
                  {row.is_active ? "Deactivate" : "Activate"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {rows.length === 0 ? <AdminEmpty>No records yet.</AdminEmpty> : null}
      </AdminTableCard>
    </div>
  );
}
