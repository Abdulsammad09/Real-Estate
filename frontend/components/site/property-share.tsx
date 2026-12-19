"use client";

import { useState } from "react";
import { useSiteLocale } from "@/components/site/site-locale";

export function PropertyShare({ url, title, inverted = false }: { url: string; title: string; inverted?: boolean }) {
  const { t } = useSiteLocale();
  const [copied, setCopied] = useState(false);
  const shareUrl = url || (typeof window !== "undefined" ? window.location.href : "");
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(`${title} ${shareUrl}`);
  const button = inverted
    ? "rounded-full border border-white/30 px-3 py-1.5 text-sm text-white hover:bg-white/10"
    : "rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-800 hover:bg-slate-50";

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mt-4 flex flex-wrap gap-2">
      <a className={button} href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`} target="_blank" rel="noreferrer">
        Facebook
      </a>
      <a className={button} href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodeURIComponent(title)}`} target="_blank" rel="noreferrer">
        X
      </a>
      <a className={button} href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`} target="_blank" rel="noreferrer">
        LinkedIn
      </a>
      <a className={button} href={`https://wa.me/?text=${encodedText}`} target="_blank" rel="noreferrer">
        {t.shareWhatsapp}
      </a>
      <button className={button} type="button" onClick={() => void copyLink()}>
        {copied ? t.linkCopied : t.copyLink}
      </button>
    </div>
  );
}
