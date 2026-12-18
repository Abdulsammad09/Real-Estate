"use client";

import { MasterCrud } from "@/components/admin/master-crud";

export default function CitiesPage() {
  return (
    <MasterCrud
      title="Cities"
      path="cities"
      fields={[
        { name: "name", label: "Name" },
        { name: "slug", label: "Slug", required: false },
        { name: "province", label: "Province" },
      ]}
      columns={[
        { key: "name", label: "Name" },
        { key: "slug", label: "Slug" },
        { key: "province", label: "Province" },
      ]}
    />
  );
}
