"use client";

import { MasterCrud } from "@/components/admin/master-crud";

export default function PropertyTypesPage() {
  return (
    <MasterCrud
      title="Property types"
      path="property-types"
      fields={[
        { name: "name", label: "Name" },
        { name: "slug", label: "Slug", required: false },
        {
          name: "category",
          label: "Category",
          type: "select",
          options: [
            { value: "residential", label: "Residential" },
            { value: "commercial", label: "Commercial" },
            { value: "plot", label: "Plot" },
          ],
        },
        { name: "sort_order", label: "Sort order", type: "number", required: false },
      ]}
      columns={[
        { key: "name", label: "Name" },
        { key: "slug", label: "Slug" },
        { key: "category", label: "Category" },
      ]}
    />
  );
}
