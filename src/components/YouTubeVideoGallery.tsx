"use client";

import { useEffect, useState } from "react";
import { Play, X } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import {
  extractYouTubeId,
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
} from "@/lib/youtube";

export function YouTubeVideoGallery({
  urls,
  title,
  t,
}: {
  urls: string[];
  title: string;
  t: Dictionary;
}) {
  const videoIds = Array.from(
    new Set(
      urls
        .map((url) => extractYouTubeId(url))
        .filter((id): id is string => Boolean(id))
    )
  ).slice(0, 10);

  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeVideoId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveVideoId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeVideoId]);

  if (videoIds.length === 0) return null;

  return (
    <section className="mt-10 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-5 shadow-xs">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold text-[var(--ink)]">
          {t.game.videosTitle} ({videoIds.length})
        </h2>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-2">
        {videoIds.map((videoId, idx) => (
          <button
            key={videoId}
            type="button"
            onClick={() => setActiveVideoId(videoId)}
            aria-label={`${t.game.playVideo} ${idx + 1}`}
            className="group relative w-56 shrink-0 overflow-hidden rounded-xl border border-[var(--border-warm)] bg-black text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[var(--accent-terracotta)] sm:w-64"
          >
            <div className="aspect-video w-full overflow-hidden">
              <img
                src={getYouTubeThumbnailUrl(videoId)}
                alt={`${title} video ${idx + 1}`}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
            </div>
            <div className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/40">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-terracotta)] text-white shadow-lg transition group-hover:scale-110">
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              </span>
            </div>
          </button>
        ))}
      </div>

      {activeVideoId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
          onClick={() => setActiveVideoId(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveVideoId(null)}
              aria-label={t.game.closeVideo}
              className="absolute top-3 right-3 z-10 rounded-full bg-black/70 p-2 text-white transition hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="aspect-video w-full">
              <iframe
                src={getYouTubeEmbedUrl(activeVideoId)}
                title={title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="h-full w-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
