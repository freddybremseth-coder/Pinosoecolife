import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AnalyticsPageEvent } from "@/components/AnalyticsPageEvent";
import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { PropertyCard } from "@/components/PropertyCard";
import { SiteHeader } from "@/components/SiteHeader";
import { ecoLifeAreas } from "@/lib/ecolife-areas";
import {
  getProperties,
  fallbackProperties,
  getPropertyRef,
  getPropertyTitle,
  getPropertySearchText,
  getPropertyType,
  getRegionLabel,
  normalizeSearchText,
  propertyMatchesArea,
  propertyMatchesLifestyle,
  propertyMatchesRegion,
} from "@/lib/realtyflow";
import styles from "./properties.module.css";

const PAGE_SIZE = 12;
const BASE = "https://www.pinosoecolife.com";
const FILTER_KEYS = ["q","type","region","area","minPrice","maxPrice","bedrooms","bathrooms","minPlot","lifestyle","sort"] as const;
type Params = Record<string, string | string[] | undefined>;
const first = (value: string | string[] | undefined) => Array.isArray(value) ? value[0] || "" : value || "";
const hasFilters = (params: Params) => FILTER_KEYS.some(key => Boolean(first(params[key])));
const pageNumber = (params: Params) => {
  if (params.page === undefined) return 1;
  if (Array.isArray(params.page) || !/^[1-9]\d*$/.test(params.page)) return null;
  const n = Number(params.page);
  return Number.isSafeInteger(n) ? n : null;
};
function listingHref(params: Params, page: number, overrides: Record<string,string> = {}) {
  const query = new URLSearchParams();
  for (const key of FILTER_KEYS) {
    const value = overrides[key] ?? first(params[key]);
    if (value) query.set(key, value);
  }
  if (page > 1) query.set("page", String(page));
  const qs = query.toString();
  return "/eiendommer" + (qs ? "?" + qs : "");
}
const canonicalPath = (page: number) => listingHref({}, page);
const heading = "Hus til salgs i Spania – finn ditt hjem i innlandet";
const seoTitle = "Hus til salgs i Spania – innlandet | PinosoEcoLife";
const seoDescription = "Se hus til salgs i Spania, med fokus på villaer, fincaer og boliger med egen tomt i innlandet. Finn ditt nye hjem i Alicante og Murcia.";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Params> }): Promise<Metadata> {
  const params = await searchParams;
  const page = pageNumber(params) ?? 1;
  const filtered = hasFilters(params);
  const canonical = filtered ? "/eiendommer" : canonicalPath(page);
  return {
    title: { absolute: page > 1 ? "Hus til salgs i Spania – side " + page + " | PinosoEcoLife" : seoTitle },
    description: page > 1 ? "Utforsk flere villaer, fincaer og boliger i Alicante- og Murcia-innlandet. Side " + page + " i boligoversikten." : seoDescription,
    alternates: { canonical },
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function PropertiesPage({ searchParams }: { searchParams: Promise<Params> }) {
  const raw = await searchParams;
  const page = pageNumber(raw);
  if (page === null) notFound();
  if (raw.page === "1") redirect(listingHref(raw, 1));
  const params = Object.fromEntries(FILTER_KEYS.map(key => [key, first(raw[key])])) as Record<typeof FILTER_KEYS[number], string>;
  const isFiltered = hasFilters(raw);
  const q = normalizeSearchText(params.q || "");
  const type = (params.type || "").toLowerCase();
  const region = params.region || "";
  const area = params.area || "";
  const minPrice = Number(params.minPrice || 0);
  const maxPrice = Number(params.maxPrice || 0);
  const minBedrooms = Number(params.bedrooms || 0);
  const minBathrooms = Number(params.bathrooms || 0);
  const lifestyle = params.lifestyle || "";
  const sort = params.sort || "";
  const minPlot = Number(params.minPlot || 0);
  const inventory = await getProperties(0);
  const fallbackIds = new Set(fallbackProperties.map(property => property.id));
  const unavailable = inventory.some(property => fallbackIds.has(property.id));
  const properties = inventory.filter(property => !fallbackIds.has(property.id));

  const filtered = properties.filter((property) => {
    const haystack = getPropertySearchText(property);
    const matchesQuery = q ? haystack.includes(q) : true;
    const matchesType = type ? getPropertyType(property).toLowerCase().includes(type) : true;
    const matchesRegion = propertyMatchesRegion(property, region);
    const matchesArea = propertyMatchesArea(property, area);
    const matchesMinPrice = minPrice && property.price ? property.price >= minPrice : true;
    const matchesMaxPrice = maxPrice && property.price ? property.price <= maxPrice : true;
    const matchesBedrooms = minBedrooms && property.bedrooms ? property.bedrooms >= minBedrooms : true;
    const matchesBathrooms = minBathrooms && property.bathrooms ? property.bathrooms >= minBathrooms : true;
    const matchesLifestyle = propertyMatchesLifestyle(property, lifestyle);
    return (
      matchesQuery &&
      matchesType &&
      matchesRegion &&
      matchesArea &&
      matchesMinPrice &&
      matchesMaxPrice &&
      matchesBedrooms &&
      matchesBathrooms &&
      matchesLifestyle &&
      (!minPlot || (Number(property.plot_size || 0) >= minPlot))
    );
  });

  const sorted = [...filtered].sort((a, b) => {
    let order = 0;
    if (sort === "price-asc") order = Number(a.price || Number.MAX_SAFE_INTEGER) - Number(b.price || Number.MAX_SAFE_INTEGER);
    if (sort === "price-desc") order = Number(b.price || 0) - Number(a.price || 0);
    if (sort === "area-desc") order = Number(b.built_area || b.area || 0) - Number(a.built_area || a.area || 0);
    if (sort === "plot-desc") order = Number(b.plot_size || 0) - Number(a.plot_size || 0);
    return order || getPropertyRef(a).localeCompare(getPropertyRef(b)) || String(a.id).localeCompare(String(b.id));
  });
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  if (page > totalPages && !unavailable) notFound();
  const offset = (page - 1) * PAGE_SIZE;
  const visible = sorted.slice(offset, offset + PAGE_SIZE);
  const pageLinks = [...new Set([1, page - 1, page, page + 1, totalPages])].filter(n => n >= 1 && n <= totalPages).sort((a,b) => a-b);
  const pageUrl = BASE + listingHref(raw, page);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", "@id": pageUrl + "#webpage", url: pageUrl, name: heading, description: seoDescription, inLanguage: "nb-NO", isPartOf: { "@id": BASE + "/#website" }, mainEntity: { "@id": pageUrl + "#list" } },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Forside", item: BASE + "/" }, { "@type": "ListItem", position: 2, name: "Eiendommer", item: BASE + "/eiendommer" }, ...(page > 1 ? [{ "@type": "ListItem", position: 3, name: "Side " + page, item: pageUrl }] : [])] },
      { "@type": "ItemList", "@id": pageUrl + "#list", numberOfItems: visible.length, itemListElement: visible.map((property, i) => ({ "@type": "ListItem", position: i + 1, name: getPropertyTitle(property), url: BASE + "/eiendommer/" + encodeURIComponent(getPropertyRef(property)) })) },
    ],
  };

  const locationLabel = area || getRegionLabel(region);

  return (
    <main className={styles.listingPage}>
      <SiteHeader />
      {!isFiltered && !unavailable && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      {page === 1 && FILTER_KEYS.some(key => key !== "sort" && Boolean(params[key])) && <AnalyticsPageEvent event="search_properties" category="property" />}

      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <nav className={styles.breadcrumb} aria-label="Brødsmuler"><Link href="/">Forside</Link><span aria-hidden="true">›</span>{page > 1 ? <><Link href="/eiendommer">Eiendommer</Link><span aria-hidden="true">›</span><span aria-current="page">Side {page}</span></> : <span aria-current="page">Eiendommer</span>}</nav>
          <h1 className={styles.title}>{heading}{page > 1 ? " – side " + page : ""}</h1>
          <p className={styles.lead}>Hos PinosoEcoLife finner du hus til salgs i det spanske innlandet, med særlig fokus på frittliggende villaer, tradisjonelle fincaer og boliger med romslige tomter. Utforsk vårt boligtilbud i Alicante og Murcia, enten du ønsker et innflyttingsklart hus eller drømmer om å bygge ditt eget hjem.</p>
          {locationLabel && <p className={styles.lead}>Du ser nå treff for {locationLabel}.</p>}
        </div>

        <nav className={styles.areaStrip} aria-label="Filtrer på område">
          <a className={`${styles.areaLink} ${!region && !area ? styles.areaLinkActive : ""}`} href={listingHref(raw, 1, {area:"", region:""})}>Alle</a>
          {ecoLifeAreas.map((item) => (
            <a
              className={`${styles.areaLink} ${area === item.name ? styles.areaLinkActive : ""}`}
              href={listingHref(raw, 1, {area:item.name, region:""})}
              key={item.slug}
            >
              {item.name}
            </a>
          ))}
        </nav>
      </section>

      <div className={styles.filterShell}>
        <form className={styles.filters} action="/eiendommer">
          <input name="q" aria-label="Søk etter bolig" defaultValue={params.q || ""} placeholder="Søk modell, område eller referanse" />
          {region && <input type="hidden" name="region" value={region} />}
          {area && <input type="hidden" name="area" value={area} />}
          <select name="type" aria-label="Boligtype" defaultValue={params.type || ""}>
            <option value="">Alle typer</option>
            <option>Villa</option>
            <option>Nybygg</option>
            <option>Finca</option>
            <option>Landsted</option>
            <option>Leilighet</option>
            <option>Rekkehus</option>
          </select>
          <select name="minPrice" aria-label="Pris fra" defaultValue={params.minPrice || ""}>
            <option value="">Pris fra</option>
            <option value="200000">€200 000</option>
            <option value="300000">€300 000</option>
            <option value="400000">€400 000</option>
            <option value="500000">€500 000</option>
            <option value="750000">€750 000</option>
            <option value="1000000">€1 000 000</option>
          </select>
          <select name="maxPrice" aria-label="Pris til" defaultValue={params.maxPrice || ""}>
            <option value="">Pris til</option>
            <option value="300000">€300 000</option>
            <option value="400000">€400 000</option>
            <option value="500000">€500 000</option>
            <option value="750000">€750 000</option>
            <option value="1000000">€1 000 000</option>
            <option value="1500000">€1 500 000</option>
          </select>
          <select name="bedrooms" aria-label="Soverom" defaultValue={params.bedrooms || ""}>
            <option value="">Soverom</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
          </select>
          <select name="bathrooms" aria-label="Bad" defaultValue={params.bathrooms || ""}>
            <option value="">Bad</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
          </select>
          <select name="minPlot" aria-label="Minimum tomtestørrelse" defaultValue={params.minPlot || ""}>
            <option value="">Tomtestørrelse</option>
            <option value="1000">1 000+ m²</option>
            <option value="5000">5 000+ m²</option>
            <option value="10000">10 000+ m²</option>
            <option value="20000">20 000+ m²</option>
          </select>
          <select name="lifestyle" aria-label="Egenskap" defaultValue={params.lifestyle || ""}>
            <option value="">Egenskap</option>
            <option value="pool">Basseng</option>
            <option value="golf">Golf</option>
          </select>
          <select name="sort" aria-label="Sortering" defaultValue={params.sort || ""}>
            <option value="">Standard rekkefølge</option>
            <option value="price-asc">Pris: lavest først</option>
            <option value="price-desc">Pris: høyest først</option>
            <option value="area-desc">Størst bolig først</option>
            <option value="plot-desc">Størst tomt først</option>
          </select>
          <button type="submit">Vis treff</button>
        </form>
      </div>

      <section className={styles.catalogue}>
        <div className={styles.catalogueHeading}>
          <h2>{unavailable ? "Boligoversikten er midlertidig utilgjengelig" : sorted.length + (sorted.length === 1 ? " bolig" : " boliger") + " til salgs" + (area ? " i " + area : " i Spania")}</h2>
          <p>Pris og tilgjengelighet kan endre seg og bekreftes alltid på nytt før reservasjon eller kjøpsbeslutning.</p>
        </div>

        {visible.length > 0 ? (
          <div className={styles.grid}>
            {visible.map((property, index) => (
              <PropertyCard key={property.id || property.ref || index} property={property} priority={index < 3} />
            ))}
          </div>
        ) : (
          <div className={styles.empty}>
            <h3>{unavailable ? "Vi oppdaterer boligtilbudet" : "Ingen boliger traff disse filtrene."}</h3>
            <p>{unavailable ? "Kontakt oss gjerne for aktuelle boligmuligheter." : "Prøv et annet område, større prisintervall eller færre kriterier."}</p>
          </div>
        )}
        {visible.length > 0 && <p className={styles.range}>Viser {offset + 1}–{offset + visible.length} av {sorted.length} boliger</p>}
        {totalPages > 1 && <nav className={styles.pagination} aria-label="Sidenavigasjon for boliger">
          {page > 1 && <Link href={listingHref(raw, page - 1)} rel="prev">← Forrige</Link>}
          {pageLinks.map((n,i) => <span className={styles.pageGroup} key={n}>{i > 0 && n - pageLinks[i-1] > 1 && <span aria-hidden="true">…</span>}{n === page ? <span className={styles.currentPage} aria-current="page">{n}</span> : <Link href={listingHref(raw,n)} aria-label={"Side " + n}>{n}</Link>}</span>)}
          {page < totalPages && <Link href={listingHref(raw,page+1)} rel="next">Neste →</Link>}
        </nav>}
      </section>

      <section className={styles.contactCallout}>
        <h2>Finner du ikke boligen du leter etter?</h2>
        <p>Vi hjelper deg gjerne med å finne en bolig som passer dine ønsker, ditt budsjett og din livsstil, også dersom du ikke finner den i dagens boligoversikt.</p>
        <Link className={styles.cta} href="/kjopsprosessen#kontakt">Fortell oss hva du ser etter</Link>
      </section>

      {page === 1 && !isFiltered && <div className={styles.editorial}>
        <section>
          <h2>Boliger med egen tomt i det spanske innlandet</h2>
          <p>Drømmer du om et hus i Spania med eget basseng, en stor hage eller utsikt over vinmarker og olivenlunder? I innlandet finner du et boligmarked med andre kvaliteter enn i mange av de etablerte kystområdene.</p>
          <p>Her er det gode muligheter for å finne frittliggende boliger med romslige tomter, mer privatliv og plass til å forme eiendommen etter egne ønsker.</p>
          <p>Hos PinosoEcoLife har vi spesialisert oss på dette boligmarkedet. Vårt boligtilbud omfatter blant annet moderne villaer, tradisjonelle landeiendommer og nybygg.</p>
          <h3>Moderne villaer</h3>
          <p>En moderne villa i Spania kan gi deg høy bokomfort kombinert med romslige uteområder og landlige omgivelser. Utforsk villaer med åpne planløsninger, basseng, terrasser og god plass rundt boligen.</p>
          <h3>Tradisjonelle fincaer og landsteder</h3>
          <p>En tradisjonell finca passer for deg som ønsker en eiendom med lokal karakter og nærhet til naturen. Mange landlige eiendommer har større jordarealer, og enkelte har allerede etablerte oliventrær, mandeltrær eller annen beplantning.</p>
          <h3>Nybygg på egen tomt</h3>
          <p>Finner du ikke et eksisterende hus som passer dine ønsker, kan du også vurdere å bygge nytt. Det gir deg muligheten til å påvirke boligens planløsning, materialvalg, energiløsninger og uteområder.</p>
          <p>Mange nybygg er boligmodeller som vurderes sammen med en egnet tomt. Kontroller om tomten inngår i prisen og hvilke lokale byggeregler som gjelder.</p>
          <p>Les mer om å <Link href="/kjopsprosessen/bygge-hus-i-spania">bygge hus i Spania</Link>, eller utforsk våre <Link href="/tomter">tomter til salgs</Link>.</p>
        </section>
        <section>
          <h2>Finn riktig bolig i Alicante- og Murcia-innlandet</h2>
          <p>Fra vinområdene rundt Pinoso til fjellandskapet i Hondón-dalen byr det spanske innlandet på varierte omgivelser og ulike boligmuligheter.</p>
          <p>Vi jobber blant annet i Pinoso, La Romana, Monóvar, Aspe og Hondón-dalen. Her finner du etablerte lokalsamfunn, landlige eiendommer og muligheter for både boligkjøp og boligbygging.</p>
          <p>Hvilket område som passer best for deg, avhenger av hvordan du ønsker å leve, hvilke fasiliteter du trenger i nærheten, og hva du ønsker å få ut av eiendommen din.</p>
          <p><Link href="/omrader">Bli kjent med områdene vi jobber i</Link>, og les mer om <Link href="/livet-i-innlandet">livet i det spanske innlandet</Link>.</p>
        </section>
        <section>
          <h2>Mulighetene med en større eiendom</h2>
          <p>Med egen tomt får du muligheten til å skape mer enn bare et hjem i Spania. Kanskje ønsker du å dyrke egen mat, etablere en frukthage, produsere egen strøm eller rett og slett ha god plass rundt boligen.</p>
          <p>En større eiendom gir rom for å utvikle uteområdene over tid og tilpasse dem etter dine behov, innenfor de lokale rammene for bruk av tomten.</p>
          <p>På våre sider om <Link href="/selvforsynt-liv">selvforsynt liv</Link> kan du lære mer om mulighetene med solenergi, dyrking, vannforsyning og en mer selvforsynt hverdag i Spania.</p>
        </section>
        <section>
          <h2>Vi hjelper deg med boligkjøpet i Spania</h2>
          <p>Hos PinosoEcoLife tilbyr vi personlig rådgivning til deg som ønsker å kjøpe bolig eller bygge ditt eget hus i det spanske innlandet.</p>
          <p>Vi hjelper deg med å finne riktig område og eiendom, organisere visninger og følge opp de praktiske forholdene rundt boligkjøpet.</p>
          <p>Ønsker du å lære mer om boligmarkedet før du bestemmer deg, kan du lese vår guide til å <Link href="/kjopsprosessen/kjope-hus-i-spania">kjøpe hus i Spania med egen tomt</Link>. Du kan også bli bedre kjent med <Link href="/om-oss">oss i PinosoEcoLife</Link> og hvordan vi jobber.</p>
          <Link className={styles.cta} href="/kjopsprosessen">Slik hjelper vi deg gjennom kjøpsprosessen</Link>
        </section>
      </div>}
      <Footer />
    </main>
  );
}
