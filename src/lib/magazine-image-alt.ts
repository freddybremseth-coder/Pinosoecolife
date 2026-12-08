const IMAGE_ALT: Record<string, string> = {
  "/assets/magasin/landsbyliv-monovar.webp": "Kirke og gate i Monóvar i Alicante-innlandet",
  "/assets/magasin/vinlandskap-jumilla.webp": "Utsikt over Jumilla og jordbrukslandskapet mellom fjellene",
  "/assets/regenerativt-jordbruk-rotasjon.svg": "Illustrasjon av fire trinn i rotasjon med mobilt hønsehus og jordhvile",
};

export function magazineImageAlt(image: string | null | undefined, fallback: string): string {
  return image ? IMAGE_ALT[image] ?? fallback : fallback;
}
