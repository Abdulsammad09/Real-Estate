import { PropertyForm } from "@/components/panel/property-form";

export default function NewPropertyPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Add listing</h1>
        <p className="mt-1 text-sm text-muted-foreground">Save the draft first. Photos and a video file are added on the next screen, then you can publish.</p>
      </div>
      <PropertyForm />
    </div>
  );
}
