import { createClient } from "@supabase/supabase-js";

import { articles } from "@/lib/content";
import { ecoLifePhase2Articles } from "@/lib/ecolife-phase2";
import { ecoLifePhase2bArticles } from "@/lib/ecolife-phase2b";
import { inlandEditorialImage } from "@/lib/inland-image-policy";

const fallbackArticles = [...articles, ...ecoLifePhase2Articles, ...ecoLifePhase2bArticles];
const PINOSO_BRAND_ID = "pinosoecolife";
const curatedMagazineImages = new Map<string, string>([
  ["10000-m2-hva-gjor-du-med-plassen", "/assets/magasin/10000-m2-hva-gjor-du-med-plassen.svg"],
  ["et-annet-tempo-vanlig-tirsdag-innlandet", "/assets/magasin/et-annet-tempo-vanlig-tirsdag-innlandet.svg"],
  ["fra-supermarked-til-egen-hage", "/assets/magasin/fra-supermarked-til-egen-hage.svg"],
  ["ferske-egg-frukttraer-mer-selvberget-liv", "/assets/magasin/ferske-egg-frukttraer-mer-selvberget-liv.svg"],
  ["sykkel-fra-ytterdoren-innlandet", "/assets/magasin/sykkel-fra-ytterdoren-innlandet.svg"],
  ["naboen-mer-enn-personen-bak-veggen", "/assets/magasin/naboen-mer-enn-personen-bak-veggen.svg"],
  ["du-kjoper-rommet-rundt-huset", "/assets/magasin/du-kjoper-rommet-rundt-huset.svg"],
  ["fra-blank-tomt-til-eget-landskap", "/assets/magasin/fra-blank-tomt-til-eget-landskap.svg"],
  ["egne-druer-og-lage-vin", "/assets/magasin/egne-druer-og-lage-vin.svg"],
  ["nar-familien-kommer-pa-besok", "/assets/magasin/nar-familien-kommer-pa-besok.svg"],
  ["privatliv-er-den-nye-luksusen", "/assets/magasin/privatliv-er-den-nye-luksusen.svg"],
  ["10000-m2-i-praksis-for-du-bygger", "/assets/magasin/10000-m2-i-praksis-for-du-bygger.svg"],
  ["kjop-nybygg-i-spania", "/assets/magasin/kjop-nybygg-i-spania.svg"],
  ["trygg-kjopsprosess", "/assets/magasin/trygg-kjopsprosess.svg"],
  ["costa-blanca-nord", "/assets/magasin/costa-blanca-nord.svg"],
  ["tegn-huset-slik-du-vil-bo", "/assets/magasin/tegn-huset-slik-du-vil-bo.svg"],
  ["regenerativt-jordbruk", "/assets/regenerativt-jordbruk-rotasjon.svg"],
]);

// This article was published with a coastal image whose URL contains no coastal keywords.
// Use the approved inland brand image consistently in magazine cards, article hero and OG tags.
function editorialImageForPost(slug: string, imageUrl: string | null | undefined): string {
  const curated = curatedMagazineImages.get(slug);
  if (curated) return curated;
  return inlandEditorialImage(imageUrl);
}

const MAGAZINE_DESTINATIONS = ["magasin", "artikler", "boligartikler", "guider"];

export type PublicWebsitePost = {
  id: string;
  destination_id: string;
  destination_label: string;
  destination_path: string;
  content_type: string;
  title: string;
  slug: string;
  summary: string;
  markdown: string;
  image_url: string | null;
  tags: string[];
  published_at: string | null;
  created_at: string;
  updated_at: string | null;
};

const selectColumns = [
  "id",
  "destination_id",
  "destination_label",
  "destination_path",
  "content_type",
  "title",
  "slug",
  "summary",
  "markdown",
  "image_url",
  "tags",
  "published_at",
  "created_at",
  "updated_at",
].join(",");

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function toFallbackPost(article: (typeof fallbackArticles)[number]): PublicWebsitePost {
  return {
    id: `fallback-${article.slug}`,
    destination_id: "magasin",
    destination_label: "Magasin",
    destination_path: "/magasin",
    content_type: "magazine",
    title: article.title,
    slug: article.slug,
    summary: article.excerpt,
    markdown: article.markdown || `# ${article.title}\n\n${article.excerpt}`,
    image_url: editorialImageForPost(article.slug, article.image),
    tags: article.tags || [],
    published_at: article.date,
    created_at: article.date,
    updated_at: article.date,
  };
}

function mergeMagazinePosts(rows: PublicWebsitePost[]) {
  const bySlug = new Map<string, PublicWebsitePost>();

  // Curated Eco Life articles are a durable baseline. CMS rows with the same slug
  // may override them so editorial updates can still be published without code changes.
  for (const article of fallbackArticles) {
    bySlug.set(article.slug, toFallbackPost(article));
  }
  // The CMS query is ordered by published_at. A later edit can occur on an
  // older publication, so compare updated_at explicitly; never let the last
  // (often oldest) duplicate slug win merely because of iteration order.
  for (const row of rows) {
    const current = bySlug.get(row.slug);
    if (!current || current.id.startsWith("fallback-")) {
      bySlug.set(row.slug, row);
      continue;
    }
    const currentUpdated = Date.parse(current.updated_at || current.published_at || current.created_at) || 0;
    const candidateUpdated = Date.parse(row.updated_at || row.published_at || row.created_at) || 0;
    if (candidateUpdated > currentUpdated ||
        (candidateUpdated === currentUpdated &&
          (Date.parse(row.published_at || row.created_at) || 0) >
          (Date.parse(current.published_at || current.created_at) || 0))) {
      bySlug.set(row.slug, row);
    }
  }

  return Array.from(bySlug.values()).map((post) => ({
    ...post,
    image_url: editorialImageForPost(post.slug, post.image_url),
  })).sort((a, b) => {
    const aDate = Date.parse(a.published_at || a.created_at) || 0;
    const bDate = Date.parse(b.published_at || b.created_at) || 0;
    return bDate - aDate;
  });
}

export async function fetchPublishedPosts(destinationId: string): Promise<PublicWebsitePost[]> {
  const supabase = getSupabase();
  if (!supabase) {
    return destinationId === "magasin" ? mergeMagazinePosts([]) : [];
  }

  let query = supabase
    .from("website_posts")
    .select(selectColumns)
    .eq("brand_id", PINOSO_BRAND_ID)
    .eq("status", "published");

  query = destinationId === "magasin"
    ? query.in("destination_id", MAGAZINE_DESTINATIONS)
    : query.eq("destination_id", destinationId);

  const { data, error } = await query
    .order("published_at", { ascending: false, nullsFirst: false })
    .order("updated_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.warn("[PinosoEcoLife] Could not fetch website posts", error.message);
    return destinationId === "magasin" ? mergeMagazinePosts([]) : [];
  }

  const rows = (data || []) as unknown as PublicWebsitePost[];
  if (destinationId === "magasin") return mergeMagazinePosts(rows);
  return rows.map((post) => ({ ...post, image_url: inlandEditorialImage(post.image_url) }));
}

export async function fetchPublishedPost(destinationId: string, slug: string): Promise<PublicWebsitePost | null> {
  const supabase = getSupabase();
  if (!supabase) {
    const fallback = fallbackArticles.find((article) => article.slug === slug);
    return fallback ? toFallbackPost(fallback) : null;
  }

  let query = supabase
    .from("website_posts")
    .select(selectColumns)
    .eq("brand_id", PINOSO_BRAND_ID)
    .eq("status", "published")
    .eq("slug", slug);

  query = destinationId === "magasin"
    ? query.in("destination_id", MAGAZINE_DESTINATIONS)
    : query.eq("destination_id", destinationId);

  const { data, error } = await query
    .order("updated_at", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.warn("[PinosoEcoLife] Could not fetch website post", error.message);
    const fallback = fallbackArticles.find((article) => article.slug === slug);
    return fallback ? toFallbackPost(fallback) : null;
  }

  if (data) {
    const post = data as unknown as PublicWebsitePost;
    return { ...post, image_url: editorialImageForPost(post.slug, post.image_url) };
  }
  const fallback = fallbackArticles.find((article) => article.slug === slug);
  return fallback ? toFallbackPost(fallback) : null;
}
