"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { panelGet, panelSend, panelUpload } from "@/lib/panel-api";

type PropertyImage = {
  id: number;
  url: string | null;
  thumb_url: string | null;
  sort_order: number;
  is_cover: boolean;
};

export function PropertyImages({ propertyId }: { propertyId: string }) {
  const [images, setImages] = useState<PropertyImage[]>([]);
  const [limit, setLimit] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function load() {
    const [rows, usageResponse] = await Promise.all([
      panelGet<PropertyImage[]>(`properties/${propertyId}/images`),
      fetch("/api/panel/plan-usage"),
    ]);
    setImages(rows);
    if (usageResponse.ok) {
      const usage = (await usageResponse.json()) as { max_images_per_listing?: number };
      setLimit(usage.max_images_per_listing ?? null);
    }
  }

  useEffect(() => {
    load().catch((caught: Error) => setError(caught.message));
  }, [propertyId]);

  async function upload(fileList: FileList | null) {
    if (!fileList?.length) {
      return;
    }
    setPending(true);
    setError("");
    for (const file of Array.from(fileList)) {
      const body = new FormData();
      body.append("image", file);
      const response = await panelUpload(`properties/${propertyId}/images`, body);
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.message ?? Object.values(payload.errors ?? {}).flat().join(" ") ?? "Could not upload the image.");
        break;
      }
    }
    await load();
    setPending(false);
  }

  async function move(index: number, direction: -1 | 1) {
    const next = [...images];
    const target = index + direction;
    if (target < 0 || target >= next.length) {
      return;
    }
    [next[index], next[target]] = [next[target], next[index]];
    const response = await panelSend(`properties/${propertyId}/images/reorder`, "PUT", {
      ids: next.map((image) => image.id),
    });
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not reorder the images.");
      return;
    }
    setImages(payload.data ?? next);
  }

  async function setCover(id: number) {
    const response = await panelSend(`properties/${propertyId}/images/${id}/cover`, "PATCH");
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not set the cover image.");
      return;
    }
    await load();
  }

  async function remove(id: number) {
    const response = await panelSend(`properties/${propertyId}/images/${id}`, "DELETE");
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not delete the image.");
      return;
    }
    await load();
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Photos</h2>
          <p className="text-sm text-muted-foreground">
            JPEG, PNG, or WebP. Stored as WebP.
            {limit !== null ? ` ${images.length} of ${limit} used.` : ""}
          </p>
        </div>
        <label className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
          {pending ? "Uploading..." : "Upload images"}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            disabled={pending}
            onChange={(event) => {
              void upload(event.target.files);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {images.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">No photos yet. Upload listing images to show them on the public card.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((image, index) => (
            <div key={image.id} className="flex flex-col gap-2 rounded-xl border bg-background p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.thumb_url ?? image.url ?? ""}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-36 w-full rounded-md object-cover"
              />
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => move(index, -1)} disabled={index === 0}>
                  Up
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => move(index, 1)} disabled={index === images.length - 1}>
                  Down
                </Button>
                {image.is_cover ? (
                  <span className="self-center text-xs font-medium">Cover</span>
                ) : (
                  <Button type="button" size="sm" variant="secondary" onClick={() => setCover(image.id)}>
                    Set cover
                  </Button>
                )}
                <Button type="button" size="sm" variant="destructive" onClick={() => remove(image.id)}>
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
