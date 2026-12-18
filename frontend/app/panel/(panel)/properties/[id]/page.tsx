import { PropertyForm } from "@/components/panel/property-form";

export default async function EditPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit property</h1>
      <PropertyForm propertyId={id} />
    </div>
  );
}
