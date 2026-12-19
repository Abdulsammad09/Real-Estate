"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { panelGet, panelSend, panelUpload } from "@/lib/panel-api";

type Property = {
  video_file_url?: string | null;
};

export function PropertyVideo({ propertyId }: { propertyId: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function load() {
    const property = await panelGet<Property>(`properties/${propertyId}`);
    setUrl(property.video_file_url ?? null);
  }

  useEffect(() => {
    load().catch((caught: Error) => setError(caught.message));
  }, [propertyId]);

  async function upload(file: File | undefined) {
    if (!file) {
      return;
    }
    setPending(true);
    setError("");
    const body = new FormData();
    body.append("video", file);
    const response = await panelUpload(`properties/${propertyId}/video`, body);
    const payload = await response.json();
    setPending(false);
    if (!response.ok) {
      setError(payload.message ?? payload.errors?.video?.[0] ?? "Could not upload the video.");
      return;
    }
    setUrl(payload.data?.video_file_url ?? null);
  }

  async function remove() {
    const response = await panelSend(`properties/${propertyId}/video`, "DELETE");
    const payload = await response.json();
    if (!response.ok) {
      setError(payload.message ?? "Could not delete the video.");
      return;
    }
    setUrl(null);
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm">
      <div>
        <h2 className="text-lg font-semibold">Video</h2>
        <p className="text-sm text-muted-foreground">Upload an MP4 or WebM file up to 50 MB. A YouTube link can also be saved on the form.</p>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {url ? <video className="max-h-72 w-full rounded-xl bg-black" controls preload="metadata" src={url} /> : <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">No uploaded video yet. Choose an MP4 or WebM file for this listing.</p>}
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex h-9 cursor-pointer items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
          {pending ? "Uploading..." : "Upload video"}
          <input
            type="file"
            accept="video/mp4,video/webm"
            className="hidden"
            disabled={pending}
            onChange={(event) => {
              void upload(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </label>
        {url ? (
          <Button type="button" variant="destructive" onClick={() => void remove()}>
            Delete video
          </Button>
        ) : null}
      </div>
    </div>
  );
}
