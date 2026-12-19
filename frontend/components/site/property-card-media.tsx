"use client";

import { useState } from "react";
import { PropertyPhoto } from "@/components/site/property-photo";
import type { SiteListing } from "@/lib/site-api";

export function PropertyCardMedia({ listing }: { listing: SiteListing }) {
  const images = (listing.images ?? []).filter((image) => image.medium_url || image.url || image.thumb_url);
  const slides = images.length > 0 ? images : listing.cover_image ? [listing.cover_image] : [];
  const [index, setIndex] = useState(0);
  const current = slides[index] ?? slides[0];

  function move(direction: -1 | 1) {
    if (slides.length < 2) {
      return;
    }
    setIndex((currentIndex) => (currentIndex + direction + slides.length) % slides.length);
  }

  return (
    <div className="relative h-full min-h-[10rem] bg-slate-100">
      <PropertyPhoto
        src={current?.url}
        medium={current?.medium_url}
        thumb={current?.thumb_url}
        alt={listing.title}
        className="h-full w-full object-cover"
      />
      {slides.length > 1 ? (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/95 px-2 py-1 text-sm text-slate-800"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              move(-1);
            }}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Next photo"
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/95 px-2 py-1 text-sm text-slate-800"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              move(1);
            }}
          >
            ›
          </button>
          <span className="absolute bottom-2 right-2 rounded bg-slate-950/70 px-2 py-0.5 text-[11px] text-white">
            {index + 1}/{slides.length}
          </span>
        </>
      ) : null}
    </div>
  );
}
