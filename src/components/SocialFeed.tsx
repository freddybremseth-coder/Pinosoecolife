import Link from "next/link";
type Post = { id: string; brand: string; title: string; text: string; publishedAt: string; images: string[]; permalink: string | null; platforms: string[] };
export async function SocialFeed({ source, limit = 24, page = 1 }: { source?: string; limit?: number; page?: number }) {
  let items: Post[] = [];
  let unavailable = false;
  let hasMore = false;
  try {
    const url = new URL("https://realtyflow.chatgenius.pro/api/public/social-feed");
    url.searchParams.set("site","pinosoecolife");
    url.searchParams.set("limit",String(limit));
    url.searchParams.set("page",String(page));
    if (source) url.searchParams.set("source",source);
    const response = await fetch(url,{ cache: "no-store", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12000) });
    if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) throw new Error("Feed HTTP " + response.status);
    const result = await response.json();
    if (!Array.isArray(result.items)) throw new Error("Invalid feed");
    items = result.items;
    hasMore = result.hasMore === true;
  } catch (error) { console.warn("[SocialFeed] upstream unavailable", error instanceof Error ? error.message : "unknown"); unavailable = true; }
  return <section aria-label="Siste innlegg" style={{maxWidth:1200,margin:"auto",padding:"32px 24px"}}>
    <h2>Siste fra PinosoEcoLife og Doña Anna</h2>
    {unavailable ? <p>Innleggene er midlertidig utilgjengelige.</p> : items.length === 0 ? <p>Her vises nye innlegg når de er klare.</p> : <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,280px),1fr))",gap:24,alignItems:"start"}}>
      {items.map(post => { const headline = post.title && !/\b(?:post|article|innlegg)\s*\(/i.test(post.title) ? post.title : (post.text.split(/[.!?\n]/)[0] || post.brand).slice(0,100); const copy = post.text.startsWith(headline+"\n") ? post.text.slice(headline.length).trim() : post.text; return <article key={post.id} style={{border:"1px solid #d5d9ce",borderRadius:12,overflow:"hidden",padding:16}}>
        {post.images?.slice(0,1).map((image,i) => <img key={i} src={image} alt={post.title || "Bilde fra innlegget"} loading="lazy" referrerPolicy="no-referrer" style={{width:"100%",aspectRatio:"4 / 3",objectFit:"cover",borderRadius:8}} />)}
        <p><strong>{post.brand === "donaanna" ? "Doña Anna" : "PinosoEcoLife"}</strong> · {new Date(post.publishedAt).toLocaleDateString("nb-NO")}</p>
        <h3>{headline}</h3>
        <p>{copy.length > 150 ? copy.slice(0,150).trimEnd()+"…" : copy}</p><details><summary style={{cursor:"pointer",fontWeight:600,padding:"12px 0"}}>Les hele innlegget</summary><p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{copy}</p>{post.images?.slice(1).map((image,i)=><img key={i} src={image} alt={headline} loading="lazy" style={{width:"100%",borderRadius:8}} />)}
        {post.permalink && <a href={post.permalink} target="_blank" rel="noopener noreferrer">Se originalinnlegget</a>}
      </details></article>; })}
    </div>}
    {limit > 3 && !unavailable && <nav aria-label="Bla i innlegg" style={{display:"flex",gap:24,justifyContent:"center",marginTop:32}}>
      {page > 1 && <Link href={"/livet-pa-landet?"+new URLSearchParams({...source?{source}:{},page:String(page-1)}).toString()}>← Nyere innlegg</Link>}
      {hasMore && <Link href={"/livet-pa-landet?"+new URLSearchParams({...source?{source}:{},page:String(page+1)}).toString()}>Vis flere innlegg →</Link>}
    </nav>}
    {limit <= 3 && <Link href="/livet-pa-landet">Se alle innlegg →</Link>}
  </section>;
}
