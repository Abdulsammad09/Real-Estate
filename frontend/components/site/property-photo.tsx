export function PropertyPhoto({
  src,
  medium,
  thumb,
  alt,
  className,
  priority = false,
}: {
  src?: string | null;
  medium?: string | null;
  thumb?: string | null;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const fallback = medium || src || thumb;
  if (!fallback) {
    return <div className={`flex items-center justify-center bg-slate-200 text-sm text-slate-500 ${className ?? ""}`}>No photo</div>;
  }

  const srcSet = [
    thumb ? `${thumb} 400w` : null,
    medium ? `${medium} 1280w` : null,
    src ? `${src} 1920w` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={fallback}
      srcSet={srcSet || undefined}
      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      className={className}
    />
  );
}
