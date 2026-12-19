import { PropertiesSearchPage as PlotsSearch } from "@/app/site/properties/page";
import { tenantMetadata } from "@/lib/seo/metadata";

export function generateMetadata() {
  return tenantMetadata({
    title: "Plots and land",
    description: "Published plot, land, and commercial plot listings.",
    path: "/plots",
  });
}

export default function PlotsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <PlotsSearch
      searchParams={searchParams.then((params) => ({ ...params, category: "plot" }))}
      plots
      fullWidth
    />
  );
}
