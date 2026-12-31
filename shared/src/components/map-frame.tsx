"use client";
import { useState } from "react";
import { MapPin } from "lucide-react";

/** Google Maps is about 400 KB, so it is fetched only when someone asks to see it. */
export function MapFrame({ query, className }: { query: string; className: string }) {
  const [open, setOpen] = useState(false);
  const q = encodeURIComponent(query);
  if (open) return <iframe title="School location map" className={className} src={`https://www.google.com/maps?q=${q}&output=embed`} />;
  return (
    <div className={`grid place-content-center justify-items-center gap-4 bg-paper p-8 text-center ${className}`}>
      <MapPin size={40} aria-hidden className="text-brand" />
      <p className="max-w-sm font-semibold text-ink">{query}</p>
      <button type="button" className="btn-primary px-6 py-3" onClick={() => setOpen(true)}>Show map</button>
      <a className="text-sm underline" href={`https://www.google.com/maps?q=${q}`} target="_blank" rel="noreferrer">Open in Google Maps</a>
    </div>
  );
}
