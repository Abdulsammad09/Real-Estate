import { openStreetMapEmbed, openStreetMapLink, type MapPoint } from "@/lib/map";
import { getSiteCopy } from "@/lib/site-locale-server";

export async function PropertyMap({ point, title }: { point: MapPoint; title: string }) {
  const t = await getSiteCopy();
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <iframe
        title={`Map of ${title}`}
        src={openStreetMapEmbed(point)}
        className="h-[22rem] w-full border-0 bg-slate-100"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <p className="text-sm leading-6 text-slate-600">{point.label}</p>
        <a
          href={openStreetMapLink(point)}
          target="_blank"
          rel="noreferrer"
          className="text-sm font-medium text-slate-900 underline-offset-4 hover:underline"
        >
          {t.openMapOsm}
        </a>
      </div>
      <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">Map data from OpenStreetMap contributors.</p>
    </div>
  );
}
