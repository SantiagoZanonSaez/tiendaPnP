const LOCAL_SAMPLE_COVERS = new Set([
  "/covers/bastion-solstice.svg",
  "/covers/cartographers-ink.svg",
  "/covers/guild-express.svg",
  "/covers/crypt-of-ashes.svg",
]);

const MEDIA_PREFIXES = ["covers/", "media/", "herobanner/", "game-content/"];

function toProxyMediaPath(key: string): string {
  return `/api/media/${key
    .replace(/^\/+/, "")
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/")}`;
}

/**
 * Resolves cover/gallery/banner URLs so R2 keys and private *.r2.cloudflarestorage.com URLs
 * are served via /api/media/..., while preserving public CDN URLs and local demo SVGs.
 */
export function resolveMediaUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return trimmed;
  if (trimmed.startsWith("/api/media/") || LOCAL_SAMPLE_COVERS.has(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.hostname.endsWith(".r2.cloudflarestorage.com")) {
        const pathNoSlash = decodeURIComponent(parsed.pathname).replace(/^\/+/, "");
        const matchedPrefix = MEDIA_PREFIXES.find((prefix) =>
          pathNoSlash.includes(prefix)
        );
        if (matchedPrefix) {
          const idx = pathNoSlash.indexOf(matchedPrefix);
          return toProxyMediaPath(pathNoSlash.slice(idx));
        }
        return toProxyMediaPath(pathNoSlash);
      }
    } catch {
      // Return original URL if parsing fails
    }
    return trimmed;
  }

  const cleanKey = trimmed.replace(/^\/+/, "");
  if (MEDIA_PREFIXES.some((prefix) => cleanKey.startsWith(prefix))) {
    return toProxyMediaPath(cleanKey);
  }
  return trimmed;
}
