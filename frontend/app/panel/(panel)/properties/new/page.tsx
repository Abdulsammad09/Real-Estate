import { PropertyForm } from "@/components/panel/property-form";

export default function NewPropertyPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Add property</h1>
      <PropertyForm />
    </div>
  );
}
