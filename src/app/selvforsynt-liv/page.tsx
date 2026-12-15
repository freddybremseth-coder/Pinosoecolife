import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { selfSufficientTopics } from "@/lib/self-sufficient-content";
import styles from "./self-sufficient.module.css";
import { fetchPublishedPosts } from "@/lib/website-content";
import { editorialSilo } from "@/lib/editorial-silos";

export const metadata = {
  title: "Selvforsynt liv i Spania | Solenergi, dyrking og store tomter",
  description: "Utforsk et mer selvstendig liv i Alicante-innlandet: solceller, dyrking, regenerativt jordbruk, tomteplanlegging, årstider, vann, småbruk og planlegging av stor tomt. Praktiske guider uten urealistiske løfter.",
  alternates: { canonical: "/selvforsynt-liv" },
};

export default async function SelfSufficientLifePage() {
  const articles = (await fetchPublishedPosts("magasin")).filter(post => editorialSilo(post.slug) === "selvforsynt-liv");
  const breadcrumbs = [{ name: "Forside", href: "/" }, { name: "Livet i innlandet", href: "/livet-i-innlandet" }, { name: "Selvforsynt liv", href: "/selvforsynt-liv" }];
  const breadcrumbSchema = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: breadcrumbs.map((crumb, index) => ({ "@type": "ListItem", position: index + 1, name: crumb.name, item: `https://www.pinosoecolife.com${crumb.href}` })) };
  return (
    <main>
      <SiteHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <section className={styles.hero}>
        <div className={styles.container}>
          <nav aria-label="Brødsmuler"><Link href="/">Forside</Link> <span aria-hidden="true">›</span> <Link href="/livet-i-innlandet">Livet i innlandet</Link> <span aria-hidden="true">›</span> <span aria-current="page">Selvforsynt liv</span></nav>
          <p className={styles.eyebrow}>Pinoso Eco Life · Kunnskap</p>
          <h1>Et mer selvstendig liv. På dine premisser.</h1>
          <p>Drømmer du om egen mat, solenergi og plass rundt huset? Her finner du praktisk kunnskap om mulighetene og begrensningene ved et mer selvforsynt liv i Alicante- og Murcia-innlandet.</p>
          <a className={styles.heroLink} href="#temaer">Utforsk temaene <ArrowRight size={18} /></a>
        </div>
      </section>
      <section className={styles.container} id="temaer">
        <div className={styles.sectionHead}>
          <p className={styles.eyebrow}>Ni veier inn i Eco Life</p>
          <h2>Begynn med det som betyr mest for deg.</h2>
          <p>Du behøver ikke bli fullstendig selvforsynt. Kanskje er målet lavere energiforbruk, en kjøkkenhage eller bare mer plass til å leve.</p>
          <p>Et mer selvberget liv kan begynne med noen frukttrær, urter til middagen eller ferske egg fra et lite, lovlig hønsehold. Du trenger ikke bruke hele eiendommen til produksjon. Tenk gjennom sesonger, daglig stell, feriefravær og lokale regler før du velger hva tomten skal brukes til. Våre guider om <Link href="/selvforsynt-liv/dyr-og-smabruk">dyr og småbruk</Link>, <Link href="/selvforsynt-liv/dyrk-egen-mat">dyrking av egen mat</Link> og <Link href="/selvforsynt-liv/aret-pa-fincaen">året på fincaen</Link> hjelper deg videre.</p>
        </div>
        <div className={styles.grid}>
          {selfSufficientTopics.map((topic, index) => (
            <Link className={styles.card} href={`/selvforsynt-liv/${topic.slug}`} key={topic.slug}>
              <span className={styles.number}>{String(index + 1).padStart(2, "0")}</span>
              <h3>{topic.title}</h3>
              <p>{topic.lead}</p>
              <span className={styles.cardLink}>Les guiden <ArrowRight size={17} /></span>
            </Link>
          ))}
        </div>
      </section>
      {articles.length > 0 && (
        <section className={styles.container} aria-labelledby="eco-stories-title">
          <div className={styles.sectionHead}>
            <h2 id="eco-stories-title">Flere artikler om selvforsynt liv</h2>
          </div>
          <div className={styles.grid}>
            {articles.map(article => (
              <Link className={styles.card} href={`/magasin/${article.slug}`} key={article.slug}>
                <img src={article.image_url || "/assets/hero-pinoso-dream.jpg"} alt="" loading="lazy" decoding="async" style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", borderRadius: 8 }} />
                <h3>{article.title}</h3>
                <p>{article.summary}</p>
                <span className={styles.cardLink}>Les artikkelen <ArrowRight size={17} /></span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <section className={`${styles.container} ${styles.band}`}>
        <div>
          <p className={styles.eyebrow}>Planlegg ditt Eco Life</p>
          <h2>Finn ut hva som er viktig for deg.</h2>
          <p>Størrelse alene sier ikke om tomten har byggeadgang, tilstrekkelig vann eller mulighet for ønsket bruk. Vi begynner med behovene og undersøker deretter konkrete alternativer.</p>
        </div>
        <div className={styles.actions}>
          <Link href="/selvforsynt-liv/planlegger">Lag din Eco Life-plan <ArrowRight size={17} /></Link>
          <Link href="/tomter">Se aktuelle tomter <ArrowRight size={17} /></Link>
          <Link href="/magasin">Les historier fra innlandet <ArrowRight size={17} /></Link>
          <Link href="/#kontakt">Fortell oss om planen din <ArrowRight size={17} /></Link>
        </div>
      </section>
      <section className={`${styles.container} ${styles.band}`} aria-labelledby="reader-research-title">
        <div>
          <p className={styles.eyebrow}>Leserundersøkelse · ny bokidé</p>
          <h2 id="reader-research-title">The Mediterranean Homestead</h2>
          <p>Freddy Bremseth vurderer en praktisk håndbok om tomtevalg, vann, solenergi og dyrking i middelhavsklima. Se bokideen og foreslått pris i en kort engelsk undersøkelse. Ingen bestilling eller betaling.</p>
        </div>
        <div className={styles.actions}>
          <a href="https://books.freddybremseth.com/market-test?source=pinosoecolife" target="_blank" rel="nofollow noopener noreferrer">Delta i leserundersøkelsen <ArrowRight size={17} /></a>
        </div>
      </section>
      <Footer />
    </main>
  );
}
