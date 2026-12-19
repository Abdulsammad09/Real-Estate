import { UnsubscribeSavedSearch } from "@/components/site/unsubscribe-saved-search";
import { tenantMetadata } from "@/lib/seo/metadata";

export function generateMetadata() {
  return tenantMetadata({
    title: "Unsubscribe",
    description: "Stop saved search alerts.",
    path: "/saved-search/unsubscribe",
  });
}

export default function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4 px-4 py-12">
      <h1 className="text-3xl font-semibold text-slate-900">Unsubscribe</h1>
      <UnsubscribeSavedSearch searchParams={searchParams} />
    </main>
  );
}
