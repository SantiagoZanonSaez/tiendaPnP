"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Download, X } from "lucide-react";

export function DownloadGameButton({
  gameId,
  guestToken,
  label,
  loadingLabel = "Preparando...",
  className,
  iconClassName = "h-3.5 w-3.5",
}: {
  gameId: string;
  guestToken?: string;
  label: string;
  loadingLabel?: string;
  className: string;
  iconClassName?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!errorMsg) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setErrorMsg(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [errorMsg]);

  async function handleDownload() {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({ mode: "json" });
      if (guestToken) {
        params.set("token", guestToken);
      }
      const res = await fetch(`/api/games/${gameId}/download?${params.toString()}`, {
        method: "GET",
        cache: "no-store",
      });
      const raw = await res.text();
      const data = raw ? (JSON.parse(raw) as { url?: string; error?: string }) : {};

      if (!res.ok || !data.url) {
        throw new Error(data.error || `Error (${res.status})`);
      }

      const link = document.createElement("a");
      link.href = data.url;
      link.rel = "noopener noreferrer";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "No se pudo descargar el archivo."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={handleDownload}
        disabled={loading}
        className={`${className} disabled:opacity-60`}
      >
        <Download className={iconClassName} />
        <span>{loading ? loadingLabel : label}</span>
      </button>

      {errorMsg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setErrorMsg(null)}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                  <AlertCircle className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-[var(--ink)]">
                    Descarga limitada temporalmente
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                    {errorMsg}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                aria-label="Cerrar"
                className="rounded-full border border-[var(--border-warm)] p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-linen)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="rounded-xl bg-[var(--ink)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-terracotta)]"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
