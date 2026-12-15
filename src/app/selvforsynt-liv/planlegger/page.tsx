import Link from "next/link";
import { Footer } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";
import { EcoLifePlanner } from "@/components/EcoLifePlanner";
import styles from "../self-sufficient.module.css";

export const metadata = {
  title: "Min Spaniadrøm | Planlegg livet i innlandet",
  description: "Lag en foreløpig Eco Life-profil med ønsket tomtestørrelse, solenergi, dyrking og vann. Finn aktuelle tomter etter areal og pris.",
  alternates: { canonical: "/selvforsynt-liv/planlegger" },
};

export default function EcoLifePlannerPage() {
  const breadcrumbs = [{ name: "Forside", href: "/" }, { name: "Livet i innlandet", href: "/livet-i-innlandet" }, { name: "Selvforsynt liv", href: "/selvforsynt-liv" }, { name: "Min Spaniadrøm", href: "/selvforsynt-liv/planlegger" }];
  const breadcrumbSchema = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: breadcrumbs.map((crumb, index) => ({ "@type": "ListItem", position: index + 1, name: crumb.name, item: `https://www.pinosoecolife.com${crumb.href}` })) };
  return (
    <main>
      <SiteHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <header className={styles.guideHero}>
        <div className={styles.container}>
          <nav className={styles.backLink} aria-label="Brødsmuler" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}><Link href="/">Forside</Link><span aria-hidden="true">›</span><Link href="/livet-i-innlandet">Livet i innlandet</Link><span aria-hidden="true">›</span><Link href="/selvforsynt-liv">Selvforsynt liv</Link><span aria-hidden="true">›</span><span aria-current="page">Min Spaniadrøm</span></nav>
          <p className={styles.eyebrow}>Eco Life-planlegger</p>
          <h1>Min Spaniadrøm</h1>
          <p>Hva vil du ha plass til? Fordel tomten, prøv et <a href="#budsjett">budsjett for hus og tomt</a> og få en sjekkliste du kan ta med på visning.</p>
        </div>
      </header>
      <section className={`${styles.container} ${styles.plannerSection}`}>
        <EcoLifePlanner />
      </section>
      <Footer />
    </main>
  );
}
