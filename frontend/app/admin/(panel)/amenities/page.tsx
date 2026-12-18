"use client";

import { MasterCrud } from "@/components/admin/master-crud";

export default function AmenitiesPage() {
  return (
    <MasterCrud
      title="Amenities"
      path="amenities"
      fields={[
        { name: "name", label: "Name" },
        { name: "slug", label: "Slug", required: false },
        {
          name: "group",
          label: "Group",
          type: "select",
          options: [
            { value: "main", label: "Main" },
            { value: "facilities", label: "Facilities" },
            { value: "nearby", label: "Nearby" },
          ],
        },
      ]}
      columns={[
        { key: "name", label: "Name" },
        { key: "slug", label: "Slug" },
        { key: "group", label: "Group" },
      ]}
    />
  );
}
