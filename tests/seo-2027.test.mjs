import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("homepage keeps the 2027 intent-first journey and entity graph", () => {
  const page = read("src/app/page.tsx");
  assert.match(page, /id="intent-title"/);
  for (const href of ["/livet-i-innlandet", "/eiendommer", "/tomter"]) {
    assert.ok(page.includes(`href: "${href}"`), "missing intent path " + href);
  }
  assert.match(page, /"@type": "WebPage"/);
  assert.match(page, /"@type": "ItemList"/);
  assert.match(page, /https:\/\/www\.freddybremseth\.com\/#person/);
  assert.match(page, /dateModified: "2026-10-02"/);
});

test("SEO landing pages expose visible direct answers and matching FAQ schema", () => {
  const view = read("src/components/SeoLandingView.tsx");
  assert.match(view, /className=\{styles\.answerBand\}/);
  assert.match(view, />Kort svar</);
  assert.match(view, /"@type": "FAQPage"/);
  assert.match(view, /mainEntity: page\.faq\.map/);
  assert.match(view, /https:\/\/www\.freddybremseth\.com\/#person/);
  assert.match(view, /dateModified: "2026-10-02"/);

  const route = read("src/app/(seo)/[slug]/page.tsx");
  assert.match(route, /title: \{ absolute: page\.seoTitle \}/);
});

test("Freddy profile uses one canonical Person entity and a real identity sameAs", () => {
  const page = read("src/app/om-freddy/page.tsx");
  assert.match(page, /"@id": "https:\/\/www\.freddybremseth\.com\/#person"/);
  assert.match(page, /sameAs: \["https:\/\/no\.linkedin\.com\/in\/freddybremseth"\]/);
  assert.ok(!page.includes("${BASE}/om-freddy#person"), "must not create a second Freddy Person entity");
  assert.ok(!page.includes('sameAs: ["https://www.zenecohomes.com/om-freddy"]'), "brand profile pages must not be used as sameAs identities");
});

test("magazine hub and articles keep structured discovery and next steps", () => {
  const hub = read("src/app/magasin/page.tsx");
  assert.match(hub, /"@type": "CollectionPage"/);
  assert.match(hub, /"@type": "ItemList"/);
  assert.match(hub, /Fra inspirasjon til beslutning/);
  // Article dates must come from the published content, not a hardcoded update label.
  assert.match(hub, /formatDate\(featured\.published_at \|\| featured\.created_at\)/);
  assert.match(hub, /formatDate\(article\.published_at \|\| article\.created_at\)/);
  assert.doesNotMatch(hub, /Oppdatert 2\. oktober 2026/);

  const article = read("src/app/magasin/[slug]/page.tsx");
  assert.match(article, /"@id": "https:\/\/www\.freddybremseth\.com\/#person"/);
  assert.match(article, /"@type": "BreadcrumbList"/);
  assert.match(article, /Fra inspirasjon til konkret neste steg/);
});

test("buying process and area hubs expose WebPage, breadcrumbs and update signals", () => {
  const process = read("src/app/kjopsprosessen/page.tsx");
  assert.match(process, /"@type": "WebPage"/);
  assert.match(process, /"@type": "ItemList"/);
  assert.match(process, /"@type": "BreadcrumbList"/);
  // The buying hub is edited independently; require a real ISO calendar date, not the original launch date.
  const modified = process.match(/dateModified: "(\d{4}-\d{2}-\d{2})"/);
  assert.ok(modified, "buying process must expose an ISO dateModified");
  const parsed = new Date(modified[1] + "T00:00:00Z");
  assert.ok(Number.isFinite(parsed.getTime()), "dateModified must be a valid calendar date");
  assert.equal(parsed.toISOString().slice(0, 10), modified[1]);
  assert.match(process, /<Link href="\/">Forside<\/Link>/);
  for (const slug of ["kjope-hus-i-spania", "bygge-hus-i-spania", "kjope-tomt-i-spania"]) {
    assert.ok(process.includes('href: "/kjopsprosessen/' + slug + '"'), "missing buying guide " + slug);
  }
  assert.match(process, /href=\{guide\.href\}/);
  assert.match(process, /href="#kontakt"/);
  assert.match(process, /id="kontakt"/);

  const inland = read("src/app/livet-i-innlandet/page.tsx");
  assert.match(inland, /"@type": "CollectionPage"/);
  assert.match(inland, /"@type": "ItemList"/);

  const detail = read("src/app/omrader/[region]/AreaGuide.tsx");
  assert.match(detail, /author: \{ "@id": "https:\/\/www\.freddybremseth\.com\/#person" \}/);
  assert.match(detail, /dateModified: "2026-10-02"/);

  const region = read("src/app/omrader/[region]/page.tsx");
  assert.match(detail, /"@type": "WebPage"/);
  assert.match(detail, /"@type": "BreadcrumbList"/);
  assert.match(region, /areaGuideMetadata/);
  assert.match(region, /generateStaticParams/);
});

test("sitewide 2027 system, sitemap and project network stay connected", () => {
  const layout = read("src/app/layout.tsx");
  assert.match(layout, /import "\.\/design-system\.css"/);
  assert.match(layout, /import "\.\/ecolife-advisor\.css"/);
  assert.match(layout, /https:\/\/www\.freddybremseth\.com\/#person/);

  const sitemap = read("src/app/sitemap.ts");
  assert.match(sitemap, /seoLandingPages/);
  assert.match(sitemap, /ecoLifeAreas/);
  assert.match(sitemap, /fetchPublishedPosts\("magasin"\)/);

  const footer = read("src/components/Footer.tsx");
  for (const url of [
    "https://www.freddybremseth.com/",
    "https://www.zenecohomes.com/",
    "https://www.donaanna.com/",
    "https://www.chatgenius.pro/",
    "https://books.freddybremseth.com/",
    "https://art.freddybremseth.com/",
    "https://remaster.freddybremseth.com/"
  ]) assert.ok(footer.includes(url), "missing project-network link " + url);
});


test("coastal Murcia inventory stays outside the Pinoso inland journey", () => {
  const source = read("src/lib/realtyflow.ts");
  for (const term of [
    "san pedro del pinatar",
    "lo pagan",
    "san javier",
    "santiago de la ribera",
    "los alcazares",
    "mar menor",
    "pilar de la horadada",
    "torre de la horadada"
  ]) assert.ok(source.includes('"' + term + '"'), "missing coastal exclusion " + term);
  assert.match(source, /return inlandMatch && \(!coastalMatch \|\| explicitInland\);/);
});


test("geographic migration has exactly one canonical route and direct permanent redirects per area", async () => {
  const { default: config } = await import("../next.config.mjs");
  const rules = await config.redirects();
  const data = read("src/lib/ecolife-areas.ts");
  const slugs = [...data.matchAll(/^\s*slug: "([^"]+)",/gm)].map(match => match[1]);
  assert.equal(slugs.length, 15);
  const destinations = new Set();
  for (const slug of slugs) {
    const source = "/livet-i-innlandet/" + slug;
    const destination = "/omrader/" + (slug === "hondon-dalene" ? "hondon-dalen" : slug);
    const matches = rules.filter(rule => rule.source === source);
    assert.equal(matches.length, 2, source);
    assert.ok(matches.some(rule => rule.permanent && !rule.has && rule.destination === destination), source);
    assert.ok(matches.some(rule => rule.permanent && rule.has?.some(h => h.type === "host") && rule.destination === "https://www.pinosoecolife.com" + destination), source);
    assert.ok(!rules.some(rule => rule.source === destination), "redirect chain " + destination);
    destinations.add(destination);
  }
  assert.equal(destinations.size, 15);
  assert.ok(rules.some(rule => rule.source === "/omrader/aspe-monforte" && rule.destination === "/omrader" && rule.permanent));
  const sitemap = read("src/app/sitemap.ts");
  assert.ok(sitemap.includes("areaGuidePath(area.slug)"));
  assert.ok(!sitemap.includes("regions.map"));
  assert.ok(!sitemap.includes("/livet-i-innlandet/"));
  const guide = read("src/app/omrader/[region]/AreaGuide.tsx");
  assert.ok(guide.includes("canonical: areaGuidePath(area.slug)"));
  assert.ok(guide.includes('name: "Områder"'));
  assert.ok(guide.includes('aria-label="Brødsmuler"'));
  assert.ok(guide.includes("localProperties.slice(0, 6)"));
  assert.ok(guide.includes("!fallbackIds.has(property.id)"));
  assert.ok(guide.includes("<AreaPlots"));
  assert.ok(guide.includes("<ContactForm"));
  for (const path of ["src/app/omrader/page.tsx", "src/app/livet-i-innlandet/page.tsx", "src/app/magasin/[slug]/page.tsx", "src/lib/seoLandingPages.ts"]) {
    assert.ok(!read(path).includes("/livet-i-innlandet/"), "old geographic links in " + path);
  }
});
