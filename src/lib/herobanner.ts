import {
  getPublicMediaUrl,
  getR2Object,
  isImageKey,
  isR2Configured,
  listR2Objects,
  uploadR2Object,
  type R2ListedObject,
} from "./r2";

export const HERO_BANNER_ORDER_KEY = "herobanner/order.json";

export interface OrderedHeroBanner extends R2ListedObject {
  url: string;
}

export async function readHeroBannerOrder(): Promise<string[]> {
  if (!isR2Configured()) return [];
  try {
    const obj = await getR2Object(HERO_BANNER_ORDER_KEY);
    const json = new TextDecoder().decode(obj.bytes);
    const parsed = JSON.parse(json) as { keys?: unknown };
    if (!Array.isArray(parsed.keys)) return [];
    return parsed.keys.filter(
      (k): k is string => typeof k === "string" && k.startsWith("herobanner/")
    );
  } catch {
    return [];
  }
}

export async function saveHeroBannerOrder(keys: string[]): Promise<string[]> {
  const uniqueValid = Array.from(
    new Set(
      keys
        .map((k) => k.trim().replace(/^\/+/, ""))
        .filter(
          (k) => k.startsWith("herobanner/") && !k.includes("..") && isImageKey(k)
        )
    )
  );

  const payload = JSON.stringify({ keys: uniqueValid }, null, 2);
  await uploadR2Object(
    HERO_BANNER_ORDER_KEY,
    new TextEncoder().encode(payload),
    "application/json"
  );

  return uniqueValid;
}

export async function listOrderedHeroBanners(): Promise<OrderedHeroBanner[]> {
  if (!isR2Configured()) return [];

  const [objects, orderKeys] = await Promise.all([
    listR2Objects("herobanner/"),
    readHeroBannerOrder(),
  ]);

  const images = objects.filter((obj) => isImageKey(obj.key));
  const orderIndex = new Map(orderKeys.map((key, idx) => [key, idx]));

  images.sort((a, b) => {
    const idxA = orderIndex.get(a.key);
    const idxB = orderIndex.get(b.key);
    if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
    if (idxA !== undefined) return -1;
    if (idxB !== undefined) return 1;
    return a.key.localeCompare(b.key);
  });

  return images.map((obj) => ({
    ...obj,
    url: getPublicMediaUrl(obj.key),
  }));
}
