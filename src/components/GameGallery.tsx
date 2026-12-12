"use client";

import { useState } from "react";
import { resolveMediaUrl } from "@/lib/media";

export function GameGallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const uniqueImages = Array.from(
    new Set(images.filter(Boolean).map(resolveMediaUrl))
  );
  const [selected, setSelected] = useState(0);

  const safeSelected = selected < uniqueImages.length ? selected : 0;
  const current = uniqueImages[safeSelected] ?? uniqueImages[0];

  return (
    <div className="space-y-3">
      <div className="aspect-square overflow-hidden rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-linen)] shadow-sm">
        {current && (
          <img
            src={current}
            alt={title}
            className="h-full w-full object-cover"
          />
        )}
      </div>

      {uniqueImages.length > 1 && (
        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5">
          {uniqueImages.map((src, idx) => (
            <button
              key={src + idx}
              type="button"
              onClick={() => setSelected(idx)}
              className={`aspect-square overflow-hidden rounded-xl border-2 transition ${
                safeSelected === idx
                  ? "border-[var(--accent-terracotta)] shadow-xs"
                  : "border-transparent opacity-75 hover:opacity-100"
              }`}
            >
              <img
                src={src}
                alt={`${title} ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
