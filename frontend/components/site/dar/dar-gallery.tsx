"use client";

import { useState } from "react";
import { PropertyPhoto } from "@/components/site/property-photo";
import type { SiteImage } from "@/lib/public-site";

export function DarGallery({ images, title }: { images: SiteImage[]; title: string }) {
  const usable = images.filter((image) => image.medium_url || image.url || image.thumb_url);
  const [active, setActive] = useState(0);
  const current = usable[active] ?? usable[0];

  if (!current) {
    return <div className="grid aspect-[16/10] place-items-center rounded-2xl bg-muted text-sm text-muted-foreground">No photo</div>;
  }

  return (
    <div>
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-muted">
        <PropertyPhoto src={current.url} medium={current.medium_url} thumb={current.thumb_url} alt={title} priority className="h-full w-full object-cover" />
      </div>
      {usable.length > 1 ? (
        <div className="mt-3 grid grid-cols-4 gap-2">
          {usable.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActive(index)}
              className={`relative aspect-[4/3] overflow-hidden rounded-xl ring-2 transition ${active === index ? "ring-primary" : "ring-transparent hover:ring-border"}`}
            >
              <PropertyPhoto src={image.url} medium={image.medium_url} thumb={image.thumb_url} alt={`${title} photo ${index + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
