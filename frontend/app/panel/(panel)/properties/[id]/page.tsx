import { PropertyForm } from "@/components/panel/property-form";
import { PropertyImages } from "@/components/panel/property-images";
import { PropertyVideo } from "@/components/panel/property-video";

export default async function EditPropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Edit listing</h1>
        <p className="mt-1 text-sm text-muted-foreground">Update the details, then add photos and a video file below.</p>
      </div>
      <PropertyForm propertyId={id} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(18rem,0.8fr)]">
        <PropertyImages propertyId={id} />
        <PropertyVideo propertyId={id} />
      </div>
    </div>
  );
}
