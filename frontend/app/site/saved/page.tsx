import { SavedListings } from "@/components/site/saved-listings";
import { tenantMetadata } from "@/lib/seo/metadata";
import { getSiteCopy } from "@/lib/site-locale-server";

export function generateMetadata() {
  return tenantMetadata({
    title: "Saved listings",
    description: "Listings saved on this device.",
    path: "/saved",
  });
}

export default async function SavedPage() {
  const t = await getSiteCopy();
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold text-slate-900">{t.savedListings}</h1>
        <p className="text-sm text-slate-600">{t.savedCopy}</p>
      </div>
      <SavedListings />
    </main>
  );
}
