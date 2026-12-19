"use client";

import { useEffect, useState } from "react";
import { PropertyPhoto } from "@/components/site/property-photo";
import type { SiteImage } from "@/lib/public-site";

function srcOf(image: SiteImage, size: "medium" | "thumb" = "medium") {
  if (size === "thumb") {
    return image.thumb_url ?? image.medium_url ?? image.url ?? "";
  }
  return image.medium_url ?? image.url ?? image.thumb_url ?? "";
}

export function PropertyGallery({ images, title }: { images: SiteImage[]; title: string }) {
  const usable = images.filter((image) => image.medium_url || image.url);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const current = usable[active] ?? usable[0];

  useEffect(() => {
    if (!open) {
      return;
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
      if (event.key === "ArrowRight") {
        setActive((index) => (index + 1) % usable.length);
      }
      if (event.key === "ArrowLeft") {
        setActive((index) => (index - 1 + usable.length) % usable.length);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, usable.length]);

  if (!current) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center bg-slate-200 text-sm text-slate-600">
        Photos coming soon
      </div>
    );
  }

  const side = usable.slice(1, 5);

  return (
    <div className="flex flex-col gap-3">
      <div className={`grid gap-2 ${side.length > 0 ? "md:grid-cols-[minmax(0,1.6fr)_minmax(0,0.8fr)]" : ""}`}>
        <button type="button" className="overflow-hidden bg-slate-200 text-left" onClick={() => setOpen(true)}>
          <PropertyPhoto src={current.url} medium={current.medium_url} thumb={current.thumb_url} alt={title} priority className="aspect-[16/10] w-full object-cover md:h-full md:aspect-auto md:min-h-[26rem]" />
        </button>
        {side.length > 0 ? (
          <div className={`hidden gap-2 md:grid ${side.length > 2 ? "grid-cols-2 grid-rows-2" : ""}`}>
            {side.map((image, index) => (
              <button
                key={image.id}
                type="button"
                className="relative overflow-hidden bg-slate-200"
                onClick={() => {
                  setActive(index + 1);
                  setOpen(true);
                }}
              >
                <PropertyPhoto src={image.url} medium={image.medium_url} thumb={image.thumb_url} alt="" className="h-full min-h-[12.5rem] w-full object-cover" />
                {index === side.length - 1 && usable.length > side.length + 1 ? (
                  <span className="absolute inset-0 flex items-center justify-center bg-slate-950/45 text-sm font-semibold text-white">
                    See all {usable.length} photos
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {usable.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {usable.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActive(index)}
              className={`h-16 w-24 shrink-0 overflow-hidden border-2 ${
                index === active ? "border-slate-900" : "border-transparent"
              }`}
            >
              <PropertyPhoto thumb={image.thumb_url} medium={image.medium_url} src={image.url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}

      {open ? (
        <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 p-4 text-white">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm">
              {active + 1} of {usable.length}
            </p>
            <button type="button" className="rounded-lg bg-white/10 px-3 py-1.5 text-sm" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
          <div className="flex flex-1 items-center gap-3">
            <button
              type="button"
              className="rounded-lg bg-white/10 px-3 py-2 text-sm"
              onClick={() => setActive((index) => (index - 1 + usable.length) % usable.length)}
            >
              Prev
            </button>
            <img src={srcOf(usable[active] ?? current)} alt={title} className="max-h-[80vh] w-full object-contain" />
            <button
              type="button"
              className="rounded-lg bg-white/10 px-3 py-2 text-sm"
              onClick={() => setActive((index) => (index + 1) % usable.length)}
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
