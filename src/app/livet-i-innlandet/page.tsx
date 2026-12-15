import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";

import { Footer } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";
import styles from "../ecolife-editorial.module.css";
import { fetchPublishedPosts } from "@/lib/website-content";
import { editorialSilo } from "@/lib/editorial-silos";

export const metadata = {
  title: "Livet i innlandet",
  description:
    "Utforsk hverdagsliv, lokale opplevelser, kultur og mulighetene ved å bo i det spanske innlandet i Alicante og Murcia.",
  alternates: { canonical: "/livet-i-innlandet" },
};

import hub from "./inland.module.css";

const originalCardCopy: Record<string, string> = {
  "et-annet-tempo-vanlig-tirsdag-innlandet": "Den største forskjellen merkes kanskje ikke i ferien, men på en helt vanlig hverdag: mindre hastverk, mer ute og mer tid i nærmiljøet.",
  "sykkel-fra-ytterdoren-innlandet": "I innlandet trenger ikke en sykkeltur starte med bilstativ og planlegging. Småveier, vinmarker og åpent landskap kan begynne rett utenfor porten.",
  "naboen-mer-enn-personen-bak-veggen": "Mindre steder kan gi en annen form for tilhørighet: de samme ansiktene, de samme butikkene og relasjoner som bygges litt etter litt."
};

export default async function InlandLifePage() {
  const articles = (await fetchPublishedPosts("magasin")).filter(post => editorialSilo(post.slug) === "livet-i-innlandet");
  const pageUrl = "https://www.pinosoecolife.com/livet-i-innlandet";
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#collection`,
        url: pageUrl,
        name: "Livet i innlandet – Pinoso Eco Life",
        description: "Utforsk hverdagsliv, lokale opplevelser, kultur og mulighetene ved å bo i det spanske innlandet i Alicante og Murcia.",
        inLanguage: "nb-NO",
        isPartOf: { "@id": "https://www.pinosoecolife.com/#website" },
        publisher: { "@id": "https://www.pinosoecolife.com/#organization" },
        author: { "@id": "https://www.freddybremseth.com/#person" },
        dateModified: "2026-12-14",
      },
      {
        "@type": "ItemList",
        name: "Temaer for livet i innlandet",
        itemListElement: ["/selvforsynt-liv", ...articles.map(post => `/magasin/${post.slug}`), "/livet-pa-landet"].map((path, index) => ({ "@type": "ListItem", position: index + 1, url: "https://www.pinosoecolife.com" + path })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Forside", item: "https://www.pinosoecolife.com/" },
          { "@type": "ListItem", position: 2, name: "Livet i innlandet", item: pageUrl },
        ],
      },
    ],
  };

  return (
    <main>
      <SiteHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className={`${styles.editorialHero} ${hub.hero}`}>
        <Image
          className={styles.heroMedia}
          src="/assets/hero-pinoso-dream.jpg"
          alt="Landskap i innlandet i Spania"
          fill
          priority
          sizes="100vw"
        />
        <div className={`${styles.heroInner} ${styles.heroInnerNarrow}`}>
          <nav aria-label="Brødsmuler"><Link href="/">Forside</Link> <span aria-hidden="true">›</span> <span aria-current="page">Livet i innlandet</span></nav>
          <p className={styles.heroEyebrow}>Pinoso Eco Life · Alicante & Murcia</p>
          <h1 className={styles.heroTitle}>Livet i innlandet</h1>
          <p className={styles.heroLead}>
            Fra en kaffe på torget til den første innhøstingen i egen hage. Utforsk landsbyene, menneskene og valgene som former livet i Alicante og Murcia.
          </p>
        </div>
      </section>

      <section className={hub.stories} aria-labelledby="topics">
        <p className={styles.sectionEyebrow}>Historier og guider</p>
        <h2 id="topics">Hvordan vil du bruke en helt vanlig tirsdag?</h2>
        <div className={styles.imageCardGrid}>
          {articles.map(article => (
            <article className={styles.imageCard} key={article.slug}>
              <Link href={`/magasin/${article.slug}`} style={{ display: "block", width: "100%", textAlign: "left", color: "inherit", textDecoration: "none" }}>
                <img className={styles.imageCardPhoto} src={article.image_url || "/assets/hero-pinoso-dream.jpg"} alt="" loading="lazy" decoding="async" />
                <div className={styles.imageCardBody}>
                  <h3>{article.title}</h3>
                  <p>{originalCardCopy[article.slug] || article.summary}</p>
                  <span className={styles.editorialLink}>Les artikkelen <ArrowRight size={16} /></span>
                </div>
              </Link>
            </article>
          ))}
        </div>
        <div className={styles.editorialCards}>
          <article className={styles.editorialCard}>
            <h3>Selvforsynt liv</h3>
            <p>Fra kjøkkenhage til vann og solenergi.</p>
            <Link className={styles.editorialLink} href="/selvforsynt-liv">Utforsk temaet <ArrowRight size={16} /></Link>
          </article>
          <article className={styles.editorialCard}>
            <h3>Livet på landet</h3>
            <p>Glimt fra Facebook og Instagram.</p>
            <Link className={styles.editorialLink} href="/livet-pa-landet">Se mer <ArrowRight size={16} /></Link>
          </article>
        </div>
        <div className={hub.links}>
          <Link href="/magasin">Les magasinet →</Link>
          <Link href="/selvforsynt-liv/aret-pa-fincaen">Året på fincaen →</Link>
          <Link href="/kjopsprosessen/bygge-hus-i-spania">Bygge hus i Spania →</Link>
          <Link href="/selvforsynt-liv/dyrk-egen-mat">Dyrke egen mat →</Link>
          <a href="https://www.donaanna.com/livet-pa-landet" target="_blank" rel="nofollow noopener noreferrer">Besøk olivenlunden i Biar ↗</a>
        </div>
        <div className={hub.places}>
          <p className={styles.sectionEyebrow}>Alicante og Murcia</p>
          <h2>Hvor passer hverdagen din?</h2>
          <Link href="/omrader">Se alle områdeguider →</Link>
        </div>
      </section>

      <section className={styles.actionBand}>
        <div>
          <p className={styles.heroEyebrow}>Område først. Tomt etterpå.</p>
          <h2>10 000 m² kan gi helt forskjellige liv.</h2>
          <p>
            Når du vet hvilket miljø du vil våkne i, hvor mye service du trenger og hva du vil gjøre med tomten, kan vi begynne å lete konkret – uten at en tilfeldig boligannonse bestemmer hvor du ender opp.
          </p>
        </div>
        <div className={styles.actionLinks}>
          <Link href="/tomter">Se aktuelle tomter <ArrowRight size={17} /></Link>
          <Link href="/selvforsynt-liv/planlegger">Lag min Spaniadrøm <ArrowRight size={17} /></Link>
          <Link href="/#kontakt"><MapPin size={16} /> Fortell oss hvordan du vil leve</Link>
        </div>
      </section>

      <div className={styles.updatedNote}>Oppdatert 14. desember 2026 · Pinoso Eco Life</div>
      <Footer />
    </main>
  );
}
