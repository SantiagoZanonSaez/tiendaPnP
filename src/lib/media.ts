const LOCAL_SAMPLE_COVERS = new Set([
  "/covers/bastion-solstice.svg",
  "/covers/cartographers-ink.svg",
  "/covers/guild-express.svg",
  "/covers/crypt-of-ashes.svg",
]);

/**
 * Resolves cover/gallery URLs so R2 keys such as "covers/foo.avif" or "/covers/foo.avif"
 * are served via /api/media/covers/foo.avif, while preserving external URLs and local demo SVGs.
 */
export function resolveMediaUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return trimmed;
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("/api/media/")
  ) {
    return trimmed;
  }
  if (LOCAL_SAMPLE_COVERS.has(trimmed)) {
    return trimmed;
  }
  const cleanKey = trimmed.replace(/^\/+/, "");
  if (
    cleanKey.startsWith("covers/") ||
    cleanKey.startsWith("media/") ||
    cleanKey.startsWith("herobanner/") ||
    cleanKey.startsWith("game-content/")
  ) {
    return `/api/media/${cleanKey
      .split("/")
      .map((segment) => encodeURIComponent(segment))
      .join("/")}`;
  }
  return trimmed;
}
