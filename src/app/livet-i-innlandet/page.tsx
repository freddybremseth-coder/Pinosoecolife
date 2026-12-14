import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";

import { Footer } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";
import { ecoLifeAreaGroups, ecoLifeAreas } from "@/lib/ecolife-areas";
import styles from "../ecolife-editorial.module.css";

export const metadata = {
  title: "Livet i innlandet",
  description:
    "Utforsk hvordan hverdagen kan se ut i Pinoso, Hondón, Aspe, La Romana, Biar, Villena, Jumilla og andre innlandsområder i Alicante og Murcia.",
  alternates: { canonical: "/livet-i-innlandet" },
};

import hub from "./inland.module.css";

export default function InlandLifePage() {
  const pageUrl = "https://www.pinosoecolife.com/livet-i-innlandet";
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${pageUrl}#collection`,
        url: pageUrl,
        name: "Livet i innlandet – Pinoso Eco Life",
        description: "Sammenlign Pinoso, Hondón, Aspe, La Romana, Biar, Villena, Jumilla og andre innlandsområder i Alicante og Murcia.",
        inLanguage: "nb-NO",
        isPartOf: { "@id": "https://www.pinosoecolife.com/#website" },
        publisher: { "@id": "https://www.pinosoecolife.com/#organization" },
        author: { "@id": "https://www.freddybremseth.com/#person" },
        dateModified: "2026-12-14",
      },
      {
        "@type": "ItemList",
        name: "Eco Life-områder i Alicante og Murcia",
        itemListElement: ecoLifeAreas.map((area, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: area.name,
          url: `https://www.pinosoecolife.com/livet-i-innlandet/${area.slug}`,
        })),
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
        <div className={hub.pictures}>
          {[
            ["Hverdagsliv", "En tirsdag i innlandet", "/magasin/et-annet-tempo-vanlig-tirsdag-innlandet", "/assets/areas.jpg"],
            ["Tomt og nybygg", "Slik kan du forme huset før byggestart", "/magasin/skreddersy-boligen-for-byggestart", "/assets/process.jpg"],
            ["Hage og gårdsliv", "Besøk olivenlunden i Biar", "https://www.donaanna.com/livet-pa-landet", "https://www.donaanna.com/donaanna/garden-2026/biar-oliventre-kraftig-stamme.webp"]
          ].map(([label,title,url,photo])=>
            <a key={url} href={url}>
              <img src={photo} alt="" width={540} height={390} loading="lazy" decoding="async" />
              <span>{label}</span><strong>{title} {url.startsWith("https")?"↗":"→"}</strong>
            </a>
          )}
        </div>
        <nav className={hub.trails} aria-label="Flere temaer i innlandet">
          {[
            ["Selvforsyning", "Fra kjøkkenhage til vann og solenergi", "/selvforsynt-liv"],
            ["Mat og kultur", "Dyrke egne druer og lage vin", "/magasin/egne-druer-og-lage-vin"],
            ["Mennesker og historier", "Hva betyr det å ha en god nabo?", "/magasin/naboen-mer-enn-personen-bak-veggen"],
            ["Fra sosiale medier", "Glimt fra Facebook og Instagram", "/livet-pa-landet"]
          ].map(([label,title,url])=>
            <Link href={url} key={url}><strong>{label} →</strong><small>{title}</small></Link>
          )}
        </nav>
        <div className={hub.links}>
          <Link href="/magasin">Alle artikler →</Link>
          <Link href="/selvforsynt-liv/aret-pa-fincaen">Året på fincaen →</Link>
          <Link href="/kjopsprosessen/bygge-hus-i-spania">Bygge hus i Spania →</Link>
          <Link href="/magasin/fra-supermarked-til-egen-hage">Dyrke egen mat →</Link>
        </div>
        <div className={hub.places}>
          <p className={styles.sectionEyebrow}>Alicante og Murcia</p>
          <h2>Hvor passer hverdagen din?</h2>
          <Link href="/omrader">Sammenlign alle {ecoLifeAreas.length} områder →</Link>
          <div className={hub.groups}>
            {ecoLifeAreaGroups.map(group=>
              <div id={group.key} key={group.key}>
                <h3>{group.title}</h3>
                {ecoLifeAreas.filter(area=>area.zone===group.key).map(area=>
                  <Link key={area.slug} href={`/livet-i-innlandet/${area.slug}`}>{area.name}</Link>
                )}
              </div>
            )}
          </div>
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
