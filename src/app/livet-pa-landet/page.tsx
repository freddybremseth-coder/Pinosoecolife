import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { SocialFeed } from "@/components/SocialFeed";
import styles from "./social.module.css";

export const metadata: Metadata = {
  title: "Livet på landet",
  description: "Innlegg fra PinosoEcoLife og Doña Anna om boliger, gårdsliv og oliven i det spanske innlandet.",
  alternates: { canonical: "/livet-pa-landet" }
};

type Filters = { source?: string; page?: string; category?: string };
export default async function Page({ searchParams }: { searchParams: Promise<Filters> }) {
  const { source, page: rawPage, category } = await searchParams;
  const parsed = Number(rawPage || 1);
  const page = Number.isSafeInteger(parsed) && parsed >= 1 && parsed <= 100 ? parsed : 1;
  const housing = category === "boliger" || source === "pinosoecolife";
  const filter = housing ? "pinosoecolife" : source === "donaanna" ? "donaanna" : undefined;
  return <main>
    <SiteHeader />
    <section className={styles.hero}><div className={styles.inner}>
      <p className={styles.eyebrow}>PinosoEcoLife × Doña Anna</p>
      <h1>Livet på landet i Spania</h1>
      <p className={styles.lead}>Fra hus med plass til en kjøkkenhage til innhøstingen i Biar. Her finner du innleggene våre fra Facebook og Instagram.</p>
    </div></section>
    <nav id="innlegg" aria-label="Filtrer innlegg" className={styles.filters}>
      <Link href="/livet-pa-landet#innlegg" aria-current={!filter ? "page" : undefined}>Alle innlegg</Link>
      <Link href="/livet-pa-landet?category=boliger#innlegg" aria-current={housing ? "page" : undefined}>Boliger fra PinosoEcoLife</Link>
      <Link href="/livet-pa-landet?source=donaanna#innlegg" aria-current={filter === "donaanna" ? "page" : undefined}>Gårdsliv hos Doña Anna</Link>
    </nav>
    <SocialFeed source={filter} page={page} housing={housing} limit={18} />
    <section className={styles.related}>
      <h2>Utforsk mer av livet i innlandet</h2>
      <Link href="/livet-i-innlandet">Livet i innlandet</Link><Link href="/selvforsynt-liv">Selvforsynt liv</Link>
      <a href="https://www.donaanna.com/livet-pa-landet">Fra olivengården i Biar</a>
    </section>
    <Footer />
  </main>;
}
