"use client";

import { useEffect, useState } from "react";
import { X, ZoomIn } from "lucide-react";
import { resolveMediaUrl } from "@/lib/media";

export function GameGallery({
  images,
  title,
  imageAlt,
}: {
  images: string[];
  title: string;
  imageAlt?: string;
}) {
  const uniqueImages = Array.from(
    new Set(images.filter(Boolean).map(resolveMediaUrl))
  );
  const resolvedAlt = imageAlt || title;
  const [selected, setSelected] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const safeSelected = selected < uniqueImages.length ? selected : 0;
  const current = uniqueImages[safeSelected] ?? uniqueImages[0];

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen]);

  return (
    <div>
      <div className="overflow-hidden rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] shadow-sm">
        <div className="aspect-square overflow-hidden bg-[var(--bg-linen)]">
          {current && (
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label={title}
              className="group relative block h-full w-full cursor-zoom-in focus:outline-none"
            >
              <img
                src={current}
                alt={resolvedAlt}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
              />
              <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center justify-center rounded-full bg-black/60 p-2 text-white opacity-0 shadow-md backdrop-blur-xs transition group-hover:opacity-100">
                <ZoomIn className="h-4 w-4" />
              </span>
            </button>
          )}
        </div>

        {uniqueImages.length > 1 && (
          <div className="border-t border-[var(--border-warm)] bg-[var(--bg-card)] p-1.5">
            <div className="flex flex-nowrap gap-1.5 overflow-x-auto">
              {uniqueImages.map((src, idx) => (
                <button
                  key={src + idx}
                  type="button"
                  onClick={() => setSelected(idx)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition sm:h-20 sm:w-20 ${
                    safeSelected === idx
                      ? "border-[var(--accent-terracotta)] shadow-xs"
                      : "border-transparent opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={src}
                    alt={`${resolvedAlt} ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {lightboxOpen && current && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
          onClick={() => setLightboxOpen(false)}
        >
          <div
            className="relative inline-flex max-h-[92vh] max-w-[92vw] items-center justify-center overflow-auto rounded-2xl border border-white/15 bg-black/40 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Cerrar imagen"
              className="absolute top-3 right-3 z-10 rounded-full bg-black/75 p-2 text-white shadow-md transition hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={current}
              alt={resolvedAlt}
              className="block h-auto w-auto max-h-[90vh] max-w-[90vw] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
