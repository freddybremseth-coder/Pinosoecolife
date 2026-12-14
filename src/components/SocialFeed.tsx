import Link from "next/link";
import { ArchivePhoto } from "./ArchivePhoto";
import styles from "./SocialFeed.module.css";

type Post = {
  id: string; brand: string; title: string; text: string; publishedAt: string;
  images: string[]; permalink: string | null; platforms: string[]; property?: boolean;
};
type FeedOptions = { source?: string; limit?: number; page?: number; housing?: boolean; inspiration?: boolean };

function Entry({ post }: { post: Post }) {
  const farm = post.brand === "donaanna";
  const property = !farm && post.property === true;
  const headline = post.title && !/\b(?:post|reel|article|innlegg)\s*\(|^AI-bilde:/i.test(post.title)
    ? post.title : (post.text.split(/[.!?\n]/)[0] || (farm ? "Fra gården i Biar" : "Fra innlandet")).slice(0,100);
  const copy = post.text.startsWith(headline+"\n") ? post.text.slice(headline.length).trim() : post.text;
  const reference = property ? copy.match(/\bN\d{4,6}\b/i)?.[0].toUpperCase() : undefined;
  const date = new Date(post.publishedAt).toLocaleDateString("nb-NO", {timeZone:"Europe/Madrid"});
  return <article className={styles.card}>
    <ArchivePhoto src={post.images?.[0]} label={headline} reference={reference} housing={property} />
    <p className={styles.meta}>{farm ? "Doña Anna" : "PinosoEcoLife"} · {post.platforms.join(" / ")} · {date}</p>
    <h3>{headline}</h3>
    <p className={styles.intro}>{copy}</p>
    {property && <p className={styles.note}>Pris og tilgjengelighet kan ha endret seg siden publisering.</p>}
    <details>
      <summary><span>Les hele innlegget</span><span>Vis mindre</span></summary>
      <p className={styles.copy}>{copy}</p>
      {post.images?.slice(1).map((image,i)=><img key={i} src={image} alt={headline} loading="lazy" />)}
      {reference && <Link href={"/eiendommer/"+reference} prefetch={false}>Se bolig {reference} →</Link>}
      {post.permalink && <a href={post.permalink} target="_blank" rel="noopener noreferrer">Se originalinnlegget på Facebook ↗</a>}
    </details>
  </article>;
}

export async function SocialFeed({ source, limit = 24, page = 1, housing = false, inspiration = false }: FeedOptions) {
  let items: Post[] = [];
  let unavailable = false;
  let hasMore = false;
  const params = new URLSearchParams();
  if (housing) params.set("category","boliger");
  else if (source) params.set("source",source);
  function pageLink(n: number) {
    const next = new URLSearchParams(params);
    if (!housing && !source && !inspiration) next.set("category","alle");
    next.set("page", String(n));
    return "/livet-pa-landet?" + next + "#innlegg";
  }
  try {
    const url = new URL("https://realtyflow.chatgenius.pro/api/public/social-feed");
    url.search = params.toString();
    url.searchParams.set("site","pinosoecolife");
    url.searchParams.set("limit",String(inspiration && limit <= 3 ? 18 : limit));
    url.searchParams.set("page",String(page));
    const response = await fetch(url,{ cache: "no-store", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12000) });
    if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) throw new Error("Feed HTTP " + response.status);
    const result = await response.json();
    if (!Array.isArray(result.items)) throw new Error("Invalid feed");
    items = result.items.filter((post: Post) => {
      if (housing) return post.brand === "pinosoecolife" && post.property === true;
      if (source) return post.brand === source;
      return !inspiration || post.property !== true;
    }).slice(0,limit);
    hasMore = result.hasMore === true;
  } catch (error) {
    console.warn("[SocialFeed] upstream unavailable", error instanceof Error ? error.message : "unknown");
    unavailable = true;
  }
  return <section aria-label="Siste innlegg" className={styles.feed}>
    <h2>{inspiration ? "Glimt fra innlandet" : housing ? "Boliger fra PinosoEcoLife" : source === "donaanna" ? "Fra olivengården Doña Anna" :
      source === "pinosoecolife" ? "Fra PinosoEcoLife" : "Siste fra PinosoEcoLife og Doña Anna"}</h2>
    {unavailable ? <p>Innleggene er midlertidig utilgjengelige.</p> : items.length === 0 ?
      <p>Ingen flere innlegg på denne siden.</p> :
      <div className={styles.grid}>{items.map(post => <Entry key={post.id} post={post} />)}</div>}
    {limit > 3 && !unavailable && <nav aria-label="Bla i innlegg" className={styles.pages}>
      {page > 1 && <Link href={pageLink(page-1)}>← Nyere innlegg</Link>}
      {hasMore && <Link href={pageLink(page+1)}>Vis flere innlegg →</Link>}
    </nav>}
    {limit <= 3 && <Link className={styles.pages} href="/livet-pa-landet">Flere glimt fra innlandet →</Link>}
  </section>;
}
