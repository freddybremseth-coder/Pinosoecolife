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
  return (
    <main>
      <SiteHeader />
      <header className={styles.guideHero}>
        <div className={styles.container}>
          <Link className={styles.backLink} href="/selvforsynt-liv">← Tilbake til Selvforsynt liv</Link>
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
