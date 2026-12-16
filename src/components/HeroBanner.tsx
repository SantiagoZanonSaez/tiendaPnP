"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Locale } from "@/lib/i18n/dictionaries";
import { LanguageToggle } from "./LanguageToggle";

export interface HeroBannerSlide {
  key: string;
  url: string;
  alt: string;
}

export function HeroBanner({
  slides,
  brandName,
  locale,
  showLanguageToggle = false,
}: {
  slides: HeroBannerSlide[];
  brandName: string;
  locale: Locale;
  showLanguageToggle?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const safeIndex = slides.length > 0 ? index % slides.length : 0;

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  if (slides.length === 0) {
    return (
      <section className="relative w-full border-b border-[var(--border-warm)] bg-[var(--bg-linen)]/70">
        {showLanguageToggle && (
          <div className="absolute top-3 right-3 z-20 sm:top-4 sm:right-5 shadow-md rounded-full">
            <LanguageToggle locale={locale} />
          </div>
        )}
        <div className="flex h-[220px] w-full items-center justify-center px-4 text-center sm:h-[300px] lg:h-[340px]">
          <p className="font-display text-2xl font-bold tracking-tight text-[var(--ink-muted)] sm:text-3xl">
            {brandName}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      className="relative w-full overflow-hidden border-b border-[var(--border-warm)] bg-[var(--bg-linen)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {showLanguageToggle && (
        <div className="absolute top-3 right-3 z-20 sm:top-4 sm:right-5 shadow-md rounded-full">
          <LanguageToggle locale={locale} />
        </div>
      )}
      <div className="relative h-[220px] w-full sm:h-[300px] md:h-[340px] lg:h-[380px]">
        {slides.map((slide, i) => (
          <img
            key={slide.key}
            src={slide.url}
            alt={slide.alt}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              i === safeIndex ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          />
        ))}
      </div>

      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={() =>
              setIndex((prev) => (prev - 1 + slides.length) % slides.length)
            }
            aria-label="Previous slide"
            className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white backdrop-blur-xs transition hover:bg-black/65 sm:left-5"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setIndex((prev) => (prev + 1) % slides.length)}
            aria-label="Next slide"
            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white backdrop-blur-xs transition hover:bg-black/65 sm:right-5"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/35 px-3 py-1.5 backdrop-blur-xs">
            {slides.map((slide, i) => (
              <button
                key={slide.key}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Slide ${i + 1}`}
                className={`h-2 rounded-full transition-all ${
                  i === safeIndex ? "w-6 bg-white" : "w-2 bg-white/55 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
