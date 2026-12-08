import { inlandEditorialImage } from "./inland-image-policy";

const GENERIC_MAGAZINE_IMAGES = new Set([
  "/assets/areas.jpg",
  "/assets/hero-pinoso-dream.jpg",
  "/assets/process.jpg",
]);

export function resolveMagazineImage(
  slug: string,
  incoming: string | null | undefined,
  curated: string | null | undefined,
): string {
  const clean = incoming?.trim();
  const safeIncoming = inlandEditorialImage(clean);
  const hasDedicatedCurated = !!curated && !GENERIC_MAGAZINE_IMAGES.has(curated);
  if (hasDedicatedCurated && (!clean || GENERIC_MAGAZINE_IMAGES.has(safeIncoming))) {
    return inlandEditorialImage(curated);
  }
  // Existing exception for a previously published coastal image with an opaque URL.
  if (slug === "10000-m2-hva-gjor-du-med-plassen" && !hasDedicatedCurated) {
    return "/assets/hero-pinoso-dream.jpg";
  }
  return safeIncoming;
}
