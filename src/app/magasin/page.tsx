import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Footer } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";
import { fetchPublishedPosts } from "@/lib/website-content";
import { editorialSilo } from "@/lib/editorial-silos";
import styles from "../ecolife-editorial.module.css";

// Refresh the magazine listing rather than serving an old static snapshot.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Magasin | PinosoEcoLife",
  description:
    "Historier, erfaringer og aktuelle saker om eiendom, mennesker og livet i det spanske innlandet.",
  alternates: { canonical: "/magasin" },
  openGraph: {
    title: "Magasin | PinosoEcoLife",
    description: "Historier, erfaringer og aktuelle saker fra Alicante- og Murcia-innlandet.",
    url: "https://www.pinosoecolife.com/magasin",
    siteName: "Pinoso Eco Life",
    locale: "nb_NO",
    type: "website",
  },
};

function formatDate(value?: string | null) {
  if (!value) return "Eco Life";
  return new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "long", year: "numeric" }).format(new Date(value));
}

export default async function MagazinePage() {
  const articles = (await fetchPublishedPosts("magasin")).filter(post => editorialSilo(post.slug) === "magasin");
  const [featured, ...rest] = articles;
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": "https://www.pinosoecolife.com/magasin#collection",
        url: "https://www.pinosoecolife.com/magasin",
        name: "Eco Life-magasin",
        description: "Historier, erfaringer og aktuelle saker fra Alicante- og Murcia-innlandet.",
        isPartOf: { "@id": "https://www.pinosoecolife.com/#website" },
        publisher: { "@id": "https://www.pinosoecolife.com/#organization" },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Forside", item: "https://www.pinosoecolife.com/" },
          { "@type": "ListItem", position: 2, name: "Magasin", item: "https://www.pinosoecolife.com/magasin" },
        ],
      },
      {
        "@type": "ItemList",
        name: "Publiserte artikler i Eco Life-magasinet",
        itemListElement: articles.slice(0, 30).map((article, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: article.title,
          url: `https://www.pinosoecolife.com/magasin/${article.slug}`,
        })),
      },
    ],
  };

  return (
    <main>
      <SiteHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }} />

      <section className={styles.magazineHero}>
        <div className={styles.magazineIntro}>
          <div>
            <nav aria-label="Brødsmuler"><Link href="/">Forside</Link> <span aria-hidden="true">›</span> <span aria-current="page">Magasin</span></nav>
            <h1>PinosoEcoLife Magasin</h1>
          </div>
          <p>
            Her deler vi historier, erfaringer og aktuelle saker om eiendom, mennesker og livet i det spanske innlandet.
          </p>
        </div>
      </section>

      {featured && (
        <article className={styles.featureArticle}>
          <div
            className={styles.featureMedia}
            style={{ backgroundImage: `url(${featured.image_url || "/assets/hero-pinoso-dream.jpg"})` }}
            role="img"
            aria-label={featured.title}
          />
          <div className={styles.featureContent}>
            <span className={styles.cardEyebrow}>{formatDate(featured.published_at || featured.created_at)}</span>
            <h2 className={styles.featureTitle}>{featured.title}</h2>
            <p>{featured.summary}</p>
            <Link className={styles.editorialLink} href={`/magasin/${featured.slug}`}>
              Les hovedsaken <ArrowRight size={17} />
            </Link>
          </div>
        </article>
      )}

      {rest.length > 0 && (
        <section className={styles.magazineGrid} aria-label="Flere artikler">
          {rest.map((article) => (
            <article className={styles.magazineCard} key={article.slug}>
              <img
                className={styles.magazineThumb}
                src={article.image_url || "/assets/hero-pinoso-dream.jpg"}
                alt=""
                loading="lazy"
              />
              <div className={styles.magazineCardBody}>
                <span className={styles.cardEyebrow}>{formatDate(article.published_at || article.created_at)}</span>
                <h2>{article.title}</h2>
                <p>{article.summary}</p>
                <Link className={styles.editorialLink} href={`/magasin/${article.slug}`}>
                  Les mer <ArrowRight size={16} />
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}

      {!articles.length && (
        <section className={styles.contentSection}>
          <p>Ingen artikler er publisert ennå.</p>
        </section>
      )}

      <section className={styles.actionBand}>
        <div>
          <p className={styles.heroEyebrow}>Fra inspirasjon til beslutning</p>
          <h2>Vil du vite mer om livet i innlandet?</h2>
          <p>Utforsk våre fagguider, områdeguider og aktuelle eiendommer.</p>
        </div>
        <div className={styles.actionLinks}>
          <Link href="/omrader">Sammenlign områdene <ArrowRight size={17} /></Link>
          <Link href="/kjopsprosessen/kjope-hus-i-spania">Kjøpe hus i Spania <ArrowRight size={17} /></Link>
          <Link href="/kjopsprosessen/kjope-tomt-i-spania">Kjøpe tomt i Spania <ArrowRight size={17} /></Link>
          <Link href="/#kontakt">Fortell oss hva du ser etter <ArrowRight size={17} /></Link>
        </div>
      </section>

      <div className={styles.updatedNote}>Pinoso Eco Life-magasin · Historier fra innlandet</div>
      <Footer />
    </main>
  );
}
