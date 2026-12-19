"use client";

import { useState } from "react";
import type { SiteImage } from "@/lib/public-site";

export function PropertyGallery({ images, title }: { images: SiteImage[]; title: string }) {
  const usable = images.filter((image) => image.medium_url || image.url);
  const [active, setActive] = useState(0);
  const current = usable[active] ?? usable[0];

  if (!current) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-2xl bg-slate-200 text-sm text-slate-600">
        Photos coming soon
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-2xl bg-slate-200">
        {/* Laravel storage URLs are served from the API host. */}
        <img
          src={current.medium_url ?? current.url ?? ""}
          alt={title}
          className="aspect-[16/10] w-full object-cover"
        />
      </div>
      {usable.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {usable.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setActive(index)}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 ${
                index === active ? "border-slate-900" : "border-transparent"
              }`}
            >
              <img
                src={image.thumb_url ?? image.medium_url ?? image.url ?? ""}
                alt=""
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
