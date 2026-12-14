import { AnalyticsPageEvent } from "@/components/AnalyticsPageEvent";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { CatastroSummary } from "@/components/CatastroSummary";
import { Footer } from "@/components/Footer";
import { PlotsMap } from "@/components/PlotsMap";
import { PlotPlanningInformation } from "@/components/PlotPlanningInformation";
import { extractPlotUtilities } from "@/lib/planning/plot-utilities";
import { identifyPlot } from "@/lib/planning/plot-identity";
import { ruralSigpacSearchFields } from "@/lib/planning/sigpac-search";
import { hasPlanningSource } from "@/lib/planning/plot-planning";
import { PlotEcoLifeStatus } from "@/components/PlotEcoLifeStatus";
import { SiteHeader } from "@/components/SiteHeader";
import { loadLandPlots } from "@/lib/realtyflow";
import { getEcoLifeArea } from "@/lib/ecolife-areas";
import {
  formatEuro, normalize, plotRef, getCatastroRef, getPolygon, getParcel, getPlotArea,
  getSourceTextZoning, getPlotZoning, formatZoning, matchesPolygonParcel, plotText,
  isPublicPlot, plotTown, matchesPlotArea, plotAnchor,
} from "@/lib/planning/plot-listings";
import styles from "./plots.module.css";


export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const params = await searchParams;
  // Only genuine search/filter parameters should make a listing non-indexable.
  // Tracking and Vercel share parameters must not change SEO metadata.
  const filterKeys = ["q","sted","minArea","maxPrice","zoning","polygon","parcel"] as const;
  const isFiltered = filterKeys.some((key) => {
    const value = params[key];
    return Array.isArray(value) ? value.some(Boolean) : Boolean(value);
  });

  return {
    title: "Tomter i innlandet i Alicante og Murcia",
    description:
      "Utforsk tomter i Pinoso, Monóvar, La Romana, Hondón, Aspe, Novelda, Monforte del Cid, Biar, Villena, Sax og Jumilla med kart og Catastro-referanser som utgangspunkt for videre kontroll.",
    alternates: { canonical: "/tomter" },
    ...(isFiltered ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function PlotsPage({
  searchParams,
}: {
  searchParams: Promise<{ sted?: string; q?: string; minArea?: string; maxPrice?: string; zoning?: string; polygon?: string; parcel?: string; source?: string }>;
}) {
  const params = await searchParams;
  const plots = await loadLandPlots();
  const place = typeof params.sted === "string" ? params.sted : "";
  const placeName = getEcoLifeArea(place)?.name || (place === "aspe-monforte" ? "Aspe, Monforte del Cid og Novelda" : "");
  const q = normalize(params.q);
  const minArea = Number(params.minArea || 0);
  const maxPrice = Number(params.maxPrice || 0);
  const zoning = normalize(params.zoning);
  const polygon = params.polygon || "";
  const parcel = params.parcel || "";
  const fromEcoLifePlanner = params.source === "ecolife";

  const publishedPlots = (plots ?? []).filter(isPublicPlot);
  const filtered = publishedPlots.filter((plot) => {
    const haystack = plotText(plot);
    return (
      (!place || (placeName && matchesPlotArea(plotTown(plot),place))) &&
      (!q || haystack.includes(q)) &&
      matchesPolygonParcel(plot, polygon, parcel) &&
      (!zoning || getPlotZoning(plot) === zoning) &&
      (!minArea || getPlotArea(plot) >= minArea) &&
      (!maxPrice || (Number(plot.price || 0) > 0 && Number(plot.price) <= maxPrice))
    );
  });
  const planningContextCount = filtered.filter(plot => hasPlanningSource(identifyPlot(plot).municipality??undefined)).length;
  const mapped = filtered.filter((plot) => plot.lat && plot.lng);
  const withCatastro = filtered.filter((plot) => getCatastroRef(plot) || getPolygon(plot) || getParcel(plot));

  return (
    <main>
      <SiteHeader />
      <AnalyticsPageEvent event="view_plot_list" category="plot" />
      {Boolean(q || minArea || maxPrice || zoning || polygon || parcel) && <AnalyticsPageEvent event="search_plots" category="plot" />}

      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroGrid}>
            <div>
              <p className={styles.eyebrow}>Område først · tomt nummer to</p>
              <h1 className={styles.title}>Finn tomten som kan bære livet du vil bygge.</h1>
            </div>
            <div>
              <p className={styles.lead}>
                Bruk kart, areal, pris og Catastro-data til første sortering. Deretter må hver tomt kontrolleres juridisk og teknisk før den behandles som et realistisk byggeprosjekt.
              </p>
              <div className={styles.heroLinks}>
                <Link className={styles.heroLink} href="/omrader">Finn riktig område først <ArrowRight size={17} /></Link>
                <Link className={styles.heroLink} href="/kjopsprosessen/bygge-hus-i-spania">Bygge nytt på egen tomt <ArrowRight size={17} /></Link>
                <Link className={styles.heroLink} href="/magasin/10000-m2-i-praksis-for-du-bygger">Hva må sjekkes før du bygger? <ArrowRight size={17} /></Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className={styles.filterShell}>
        {place && <div className={styles.placeFilter}><strong>Tomter i {placeName || "ukjent område"}</strong><Link href="/tomter">Vis alle områder ×</Link></div>}
        <form className={styles.filters} action="/tomter">
          {place && <input type="hidden" name="sted" value={place} />}
          {fromEcoLifePlanner && <input type="hidden" name="source" value="ecolife" />}
          <input name="q" defaultValue={params.q || ""} placeholder="Søk område, ref eller Catastro" />
          <input name="polygon" defaultValue={params.polygon || ""} placeholder="Polígono" inputMode="numeric" />
          <input name="parcel" defaultValue={params.parcel || ""} placeholder="Parcela" inputMode="numeric" />
          <select name="minArea" defaultValue={params.minArea || ""}>
            <option value="">Areal fra</option>
            <option value="300">300 m²</option>
            <option value="500">500 m²</option>
            <option value="800">800 m²</option>
            <option value="1000">1 000 m²</option>
            <option value="1500">1 500 m²</option>
            <option value="2000">2 000 m²</option>
            <option value="5000">5 000 m²</option>
            <option value="10000">10 000 m²</option>
            <option value="15000">15 000 m²</option>
            <option value="20000">20 000 m²</option>
            <option value="30000">30 000 m²</option>
          </select>
          <select name="maxPrice" defaultValue={params.maxPrice || ""}>
            <option value="">Pris til</option>
            <option value="30000">€30 000</option>
            <option value="50000">€50 000</option>
            <option value="75000">€75 000</option>
            <option value="100000">€100 000</option>
            {params.maxPrice && !["30000", "50000", "75000", "100000"].includes(params.maxPrice) && (
              <option value={params.maxPrice}>€{Number(params.maxPrice).toLocaleString("nb-NO")}</option>
            )}
          </select>
          <select name="zoning" defaultValue={params.zoning || ""}>
            <option value="">Regulering</option>
            <option value="rustico">Rústico</option>
            <option value="urbano">Urbano</option>
            <option value="urbanizable">Urbanizable</option>
          </select>
          <button type="submit">Vis tomter</button>
        </form>
      </div>

      {fromEcoLifePlanner && (
        <section className={styles.ecoLifeHandoff} aria-label="Resultater fra Eco Life-planleggeren">
          <div>
            <p className={styles.eyebrow}>Ditt Eco Life-søk</p>
            <h2>Dette er en første sortering, ikke en godkjent tomtematch.</h2>
            <p>Søket gjelder {zoning==="urbano"?"urbane tomter":zoning==="rustico"?"rustikke tomter":"tomter"} med oppgitt areal fra {minArea.toLocaleString("nb-NO")} m²{maxPrice ? ` og pris opptil ${maxPrice.toLocaleString("nb-NO")} €` : ""}. Tilgang til vann og strøm, byggbarhet, dyrking og dyrehold er ikke vurdert som en del av treffene. Disse forholdene må dokumenteres for hver tomt.</p>
          </div>
          <Link href="/selvforsynt-liv/planlegger">Endre Eco Life-planen <ArrowRight size={17} /></Link>
        </section>
      )}

      <section className={styles.process}>
        <div className={styles.processIntro}>
          <div>
            <p className={styles.eyebrow}>Før boligmodellen</p>
            <h2 className={styles.processTitle}>En stor og vakker tomt er bare starten.</h2>
          </div>
          <p>
            Vi vil først vite at stedet passer hverdagen du ønsker. Deretter må tomten tåle kontroll før arkitektur, basseng og uteområder planlegges rundt den.
          </p>
        </div>
        <div className={styles.processGrid}>
          <article className={styles.processItem}>
            <span className={styles.processNumber}>01</span>
            <h3>Riktig område</h3>
            <p>Hverdagsliv, klima, natur, reisevei og lokale tjenester bør passe før en konkret tomt får styre valget.</p>
          </article>
          <article className={styles.processItem}>
            <span className={styles.processNumber}>02</span>
            <h3>Egnet tomt</h3>
            <p>Planstatus, byggbarhet, registrering, adkomst, vann, strøm, avløp og andre forhold må kontrolleres konkret.</p>
          </article>
          <article className={styles.processItem}>
            <span className={styles.processNumber}>03</span>
            <h3>Boligen tilpasses stedet</h3>
            <p>Når tomten fungerer, kan boligmodell, orientering og uteområder tilpasses de faktiske rammene og budsjettet.</p>
          </article>
        </div>
      </section>

      <div className={styles.summaryWrap}>
        <CatastroSummary withCatastro={withCatastro.length} mapped={mapped.length} total={filtered.length} />
      </div>

      <section id="treff" className={styles.workspace}>
        <div className={styles.mapPanel}>
          <div className={styles.mapHeader}>
            <strong>Kart</strong>
            <span>{mapped.length} tomter med kartposisjon</span>
          </div>
          <PlotsMap plots={mapped} />
        </div>

        <div className={styles.list}>
          <div className={styles.resultsHeader}>
            <h2 className={styles.resultsTitle}>{plots ? filtered.length + (filtered.length===1?" tomt":" tomter") : "Tomter er midlertidig utilgjengelige"}{placeName ? " i "+placeName : ""}</h2>
            <p className={styles.resultsMeta}>{withCatastro.length} med Catastro-data · {planningContextCount} med kommunalt kildemateriale (ikke bekreftet tomtesone)</p>
          </div>

          {plots && filtered.length === 0 && (
            <article className={styles.empty}>
              <h2>Ingen tomter traff disse filtrene.</h2>
              <p>Prøv et annet område eller et bredere pris-/arealfilter. Du kan også kontakte oss hvis du vil at vi skal lete etter en bestemt type tomt.</p>
            </article>
          )}

          {filtered.map((plot) => {
            const identity = identifyPlot(plot);
            const utilities = extractPlotUtilities(plot);
            const catastroRef = identity.displayReference || "";
            const search = ruralSigpacSearchFields(identity.parcelReference);
            const plotPolygon = search?.polygon;
            const plotParcel = search?.parcel;
            const plotArea = getPlotArea(plot);

            return (
              <article className={styles.card} id={plotAnchor(plot)} key={plot.id || plotRef(plot)}>
                <div className={styles.cardTop}>
                  <div>
                    <p className={styles.cardLocation}>{identity.municipality || plot.municipality || plot.location || "Innlandet"}</p>
                    <h2>{plotRef(plot)}</h2>
                  </div>
                  <strong className={styles.price}>{formatEuro(plot.price)}</strong>
                </div>

                <dl className={styles.facts}>
                  <div className={styles.fact}><dt>Areal</dt><dd>{plotArea ? `${plotArea.toLocaleString("nb-NO")} m²` : "Ikke oppgitt"}</dd></div>
                  <div className={styles.fact}><dt>Oppgitt regulering</dt><dd>{formatZoning(plot)}</dd></div>
                  <div className={styles.fact}><dt>Vann</dt><dd>{utilities.water.length?utilities.water.map(f=>f.label).join(" · "):"Ikke oppgitt"}</dd></div>
                  <div className={styles.fact}><dt>Strøm</dt><dd>{utilities.electricity.length?utilities.electricity.map(f=>f.label).join(" · "):"Ikke oppgitt"}</dd></div>
                  {(plotPolygon || plotParcel) && <div className={styles.fact}><dt>Catastro</dt><dd>{plotPolygon ? `Pol. ${plotPolygon}` : "Pol. -"} / {plotParcel ? `Parc. ${plotParcel}` : "Parc. -"}</dd></div>}
                  {catastroRef && <div className={styles.fact}><dt>Ref. catastral</dt><dd>{catastroRef}</dd></div>}
                </dl>

                <PlotEcoLifeStatus
                  area={plotArea}
                  zoning={getPlotZoning(plot)?formatZoning(plot):undefined}
                  price={plot.price}
                  municipality={identity.municipality}
                  municipalityInferred={identity.municipalityBasis==="reference_prefix"}
                  catastroReference={catastroRef}
                  polygon={plotPolygon}
                  parcel={plotParcel}
                  utilities={utilities}
                  hasCatastro={Boolean(catastroRef || (plotPolygon && plotParcel))}
                />

                <PlotPlanningInformation recordedMunicipality={identity.recordedMunicipality} reportedZoning={plot.zoning} sourceZoning={getSourceTextZoning(plot)} municipality={identity.municipality??undefined} municipalityBasis={identity.municipalityBasis} catastroRef={catastroRef} parcelReference={identity.parcelReference} needsParcelReview={identity.needsParcelReview} lat={plot.lat} lng={plot.lng}/>

                {plot.notes && <p className={styles.notes}>{plot.notes}</p>}
                {(catastroRef || plot.lat || plot.lng) && (
                  <a className={styles.catastroLink} href={catastroRef?`/api/catastro/redirect?refcat=${encodeURIComponent(catastroRef)}`:plot.lat&&plot.lng?`/api/catastro/redirect?lat=${encodeURIComponent(String(plot.lat))}&lng=${encodeURIComponent(String(plot.lng))}`:"https://www1.sedecatastro.gob.es/Cartografia/mapa.aspx"} target="_blank" rel="noopener noreferrer">
                    {catastroRef ? "Åpne tomten i Catastro" : "Finn i Catastro fra kartposisjon"} <ExternalLink size={15} />
                  </a>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className={styles.nextStep}>
        <div>
          <p className={styles.eyebrow}>Neste steg</p>
          <h2 className={styles.nextTitle}>Fant du en tomt som ser interessant ut?</h2>
          <p>Ikke start med å bestemme husmodell. Start med å kontrollere at tomten faktisk fungerer for prosjektet og hverdagen du ønsker.</p>
        </div>
        <div className={styles.nextLinks}>
          <Link href="/kjopsprosessen">Se hvordan vi kontrollerer veien videre <ArrowRight size={17} /></Link>
          <Link href="/selvforsynt-liv/planlegg-tomten">Guide: planlegg tomt og uteområder <ArrowRight size={17} /></Link>
          <Link href="/selvforsynt-liv/vann">Guide: kontroller vann før kjøp <ArrowRight size={17} /></Link>
          <Link href="/selvforsynt-liv/planlegger">Planlegg tomten og beregn budsjettet <ArrowRight size={17} /></Link>
          <Link href="/#kontakt">Fortell oss hvilken tomt du vurderer <ArrowRight size={17} /></Link>
        </div>
      </section>

      <Footer />
    </main>
  );
}
