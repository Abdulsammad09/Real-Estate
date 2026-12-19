const KEY = "agency-shortlist";
const EVENT = "agency-shortlist-changed";

export function readShortlist(): number[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map((value) => Number(value)).filter((value) => Number.isInteger(value) && value > 0);
  } catch {
    return [];
  }
}

export function writeShortlist(ids: number[]): void {
  window.localStorage.setItem(KEY, JSON.stringify(ids));
  window.dispatchEvent(new Event(EVENT));
}

export function toggleShortlist(id: number): number[] {
  const current = readShortlist();
  const next = current.includes(id) ? current.filter((value) => value !== id) : [...current, id];
  writeShortlist(next);
  return next;
}

export function subscribeShortlist(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
