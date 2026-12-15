// Existing article URLs remain canonical; ownership controls navigation and discovery.
export type EditorialSilo = "magasin" | "livet-i-innlandet" | "selvforsynt-liv";

const lifestyleSlugs = new Set([
  "et-annet-tempo-vanlig-tirsdag-innlandet",
  "sykkel-fra-ytterdoren-innlandet",
  "naboen-mer-enn-personen-bak-veggen",
]);

export function editorialSilo(slug: string): EditorialSilo {
  if (lifestyleSlugs.has(slug)) return "livet-i-innlandet";
  if (slug === "egne-druer-og-lage-vin") return "selvforsynt-liv";
  return "magasin";
}

export type EditorialCrumb = { name: string; href: string };
export function editorialParents(slug: string): EditorialCrumb[] {
  const silo = editorialSilo(slug);
  if (silo === "magasin") return [{ name: "Magasin", href: "/magasin" }];
  const parents = [{ name: "Livet i innlandet", href: "/livet-i-innlandet" }];
  if (silo === "selvforsynt-liv") parents.push({ name: "Selvforsynt liv", href: "/selvforsynt-liv" });
  return parents;
}
