import Link from "next/link";
import { ContactForm } from "@/components/ContactForm";
import { Footer } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";
import styles from "./process.module.css";

const base = "https://www.pinosoecolife.com";
const pageUrl = base + "/kjopsprosessen";
const title = "Slik hjelper vi deg med boligkjøpet i Spania";
const description = "Vi hjelper deg med å finne riktig bolig eller tomt i det spanske innlandet, fra første samtale og visning til kjøp, bygging og overtakelse.";
const intro = "Hos PinosoEcoLife tilbyr vi personlig rådgivning til deg som ønsker å kjøpe bolig eller bygge ditt eget hus i det spanske innlandet. Vi hjelper deg gjennom hele kjøpsprosessen, fra de første samtalene og valg av område til visninger, kjøpsforberedelser og overtakelse.";

export const metadata = {
  title: { absolute: "Kjøpsprosessen – slik hjelper vi deg | PinosoEcoLife" },
  description,
  alternates: { canonical: "/kjopsprosessen" },
  openGraph: { title, description, url: pageUrl, siteName: "Pinoso Eco Life", locale: "nb_NO", type: "website" },
};

const steps = [
  { title: "Vi kartlegger dine ønsker og behov", body: ["Vi starter med en personlig samtale hvor vi blir kjent med deg og dine boligplaner. Vi snakker blant annet om budsjett, ønsket boligtype, tomtestørrelse, beliggenhet og hvordan du ønsker å bruke eiendommen.", "Slik får vi et godt utgangspunkt for å finne alternativer som passer deg."] },
  { title: "Vi finner riktig område og eiendom", body: ["Med utgangspunkt i dine ønsker ser vi nærmere på aktuelle områder, boliger og tomter. Vi hjelper deg med å sammenligne alternativene og gir deg innsikt i lokale forhold som kan ha betydning for boligvalget."], link: { href: "/omrader", label: "Bli kjent med områdene vi jobber i" } },
  { title: "Vi organiserer visninger", body: ["Når vi har funnet aktuelle eiendommer, organiserer vi visninger slik at du kan oppleve boligene, tomtene og nærområdene på nært hold.", "Vurderer du å bygge ditt eget hus, kan vi også se nærmere på aktuelle byggeprosjekter og mulighetene for individuelle tilpasninger."] },
  { title: "Vi bistår med dokumentasjon og kjøpsforberedelser", body: ["Når du har funnet en eiendom du ønsker å gå videre med, hjelper vi deg med å koordinere nødvendige undersøkelser og kjøpsforberedelser.", "Vi bistår med praktisk oppfølging og kontakt med relevante juridiske og tekniske fagpersoner, slik at du får et godt beslutningsgrunnlag før du gjennomfører kjøpet."] },
  { title: "Vi følger deg frem til overtakelse", body: ["Vi følger opp prosessen videre gjennom avtaler, kontrakter og praktiske forberedelser frem til overtakelse. Ved boligbygging hjelper vi deg også med å orientere deg gjennom de ulike fasene av byggeprosjektet.", "Du har en norskspråklig kontaktperson som kjenner boligplanene dine og kan hjelpe deg underveis."] },
];

const guides = [
  { title: "Kjøpe hus i Spania", href: "/kjopsprosessen/kjope-hus-i-spania", description: "Bli kjent med ulike boligtyper, boligprisene i innlandet og hva du bør undersøke før du kjøper et hus med egen tomt.", label: "Les guiden til å kjøpe hus i Spania" },
  { title: "Bygge hus i Spania", href: "/kjopsprosessen/bygge-hus-i-spania", description: "Lær mer om byggeprosessen, kostnadene og mulighetene for å skreddersy en bolig og eiendom etter egne ønsker.", label: "Les guiden til å bygge hus i Spania" },
  { title: "Kjøpe tomt i Spania", href: "/kjopsprosessen/kjope-tomt-i-spania", description: "Utforsk mulighetene med en større tomt, og lær mer om tomtevalg, byggbarhet, infrastruktur og andre forhold du bør undersøke.", label: "Les guiden til å kjøpe tomt i Spania" },
];

export default function BuyingProcessPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebPage", "@id": pageUrl + "#webpage", url: pageUrl, name: title, description, inLanguage: "nb-NO", isPartOf: { "@id": base + "/#website" }, about: { "@id": base + "/#organization" }, mainEntity: { "@id": pageUrl + "#service" }, author: { "@id": "https://www.freddybremseth.com/#person" }, dateModified: "2026-12-11" },
      { "@type": "Service", "@id": pageUrl + "#service", name: "Personlig rådgivning ved boligkjøp i det spanske innlandet", serviceType: "Boligkjøpsrådgivning", description: intro, provider: { "@id": base + "/#organization" }, url: pageUrl },
      { "@type": "ItemList", name: "Steg i kjøpsprosessen", itemListOrder: "https://schema.org/ItemListOrderAscending", itemListElement: steps.map((step, index) => ({ "@type": "ListItem", position: index + 1, name: (index + 1) + ". " + step.title })) },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Forside", item: base + "/" }, { "@type": "ListItem", position: 2, name: "Kjøpsprosessen", item: pageUrl }] },
      { "@type": "Person", "@id": "https://www.freddybremseth.com/#person", name: "Freddy Bremseth", url: "https://www.freddybremseth.com/" },
    ],
  };

  return (
    <main className={styles.hub}>
      <SiteHeader />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <nav className={styles.breadcrumb} aria-label="Brødsmuler"><Link href="/">Forside</Link><span aria-hidden="true">›</span><span aria-current="page">Kjøpsprosessen</span></nav>
          <h1>{title}</h1>
          <p className={styles.heroCopy}>{intro}</p>
          <a className={styles.heroCta} href="#kontakt">Kontakt oss for rådgivning</a>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Ditt eget hjem i det spanske innlandet</h2>
        <p className={styles.sectionCopy}>Kanskje drømmer du om en moderne villa med eget basseng, en tradisjonell finca omgitt av oliventrær eller en stor tomt hvor du kan bygge et hus etter egne ønsker?</p>
        <p className={styles.sectionCopy}>I innlandet i Alicante og Murcia finnes det mange muligheter for deg som ønsker mer plass, nærhet til naturen og friheten til å forme din egen eiendom.</p>
        <p className={styles.sectionCopy}>Vi har spesialisert oss på dette boligmarkedet og tar utgangspunkt i hvordan du ønsker å leve. Sammen utforsker vi områdene, boligene og mulighetene som passer dine ønsker og ditt budsjett.</p>
        <p className={styles.sectionCopy}><Link className={styles.textLink} href="/livet-i-innlandet">Bli kjent med livet i det spanske innlandet</Link>.</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Slik foregår kjøpsprosessen med PinosoEcoLife</h2>
        <p className={styles.sectionCopy}>Enten du har konkrete boligplaner eller fortsatt utforsker mulighetene, hjelper vi deg med å finne veien videre. Vi tilpasser prosessen etter hvor langt du har kommet, og hva slags eiendom du ser etter.</p>
        <div className={styles.journey}>
          {steps.map((step, index) => (
            <article className={styles.step} key={step.title}>
              <span className={styles.stepNumber} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <div className={styles.stepBody}>
                <h3>{index + 1}. {step.title}</h3>
                {step.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                {step.link && <p><Link className={styles.textLink} href={step.link.href}>{step.link.label}</Link>.</p>}
              </div>
            </article>
          ))}
        </div>
        <a className={styles.actionCta} href="#kontakt">Snakk med oss om dine boligplaner</a>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Kjøpe ferdig bolig eller bygge ditt eget hus?</h2>
        <p className={styles.sectionCopy}>Det finnes flere veier til et hjem i det spanske innlandet. Vi hjelper deg med å utforske alternativene, enten du ønsker å kjøpe en eksisterende bolig eller skape noe helt eget.</p>
        <div className={styles.optionGrid}>
          <article className={styles.hubCard}>
            <h3>Kjøpe eksisterende bolig</h3>
            <p>Ønsker du et innflyttingsklart hus eller en eiendom du kan videreutvikle over tid? Vi hjelper deg med å finne moderne villaer, tradisjonelle fincaer og andre boliger som passer dine behov.</p>
            <Link className={styles.actionCta} href="/eiendommer">Se hus til salgs i Spania</Link>
          </article>
          <article className={styles.hubCard}>
            <h3>Bygge hus på egen tomt</h3>
            <p>Ved å bygge nytt får du muligheten til å påvirke alt fra boligens plassering og planløsning til materialvalg, energiløsninger og uteområder.</p>
            <p>Vi hjelper deg med å utforske aktuelle tomter og boligprosjekter, med utgangspunkt i hvordan du ønsker at den ferdige eiendommen skal se ut.</p>
            <Link className={styles.actionCta} href="/tomter">Se tilgjengelige tomter</Link>
          </article>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Lokal kunnskap og personlig oppfølging</h2>
        <p className={styles.sectionCopy}>Det å kjøpe bolig i et annet land innebærer mange valg. Med lokal kunnskap og personlig rådgivning ønsker vi å gjøre disse valgene enklere for deg.</p>
        <p className={styles.sectionCopy}>Hos PinosoEcoLife kombinerer vi kjennskap til det lokale boligmarkedet med norskspråklig oppfølging. Vi legger vekt på å forstå dine ønsker, presentere relevante alternativer og gi deg informasjonen du trenger for å ta gode beslutninger.</p>
        <p className={styles.sectionCopy}><strong>Dette får du med PinosoEcoLife:</strong></p>
        <ul className={styles.benefits}>
          <li>Personlig rådgivning på norsk.</li>
          <li>Lokal kunnskap om Alicante- og Murcia-innlandet.</li>
          <li>Hjelp med å finne bolig, tomt eller byggeprosjekt.</li>
          <li>Oppfølging tilpasset dine ønsker og behov.</li>
          <li>Praktisk bistand gjennom kjøpsprosessen.</li>
        </ul>
        <p className={styles.sectionCopy}><Link className={styles.textLink} href="/om-freddy">Bli bedre kjent med Freddy Bremseth</Link>.</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Guider til boligkjøp i Spania</h2>
        <p className={styles.sectionCopy}>Vil du lære mer om mulighetene før du går videre med boligplanene dine? I våre guider finner du nyttig informasjon om boligkjøp, tomtevalg og boligbygging i det spanske innlandet.</p>
        <div className={styles.guideGrid}>
          {guides.map((guide) => <article className={styles.hubCard} key={guide.href}><h3>{guide.title}</h3><p>{guide.description}</p><Link className={styles.textLink} href={guide.href}>{guide.label} →</Link></article>)}
        </div>
      </section>

      <section className={styles.contact} id="kontakt">
        <div className={styles.contactInner}>
          <div>
            <h2>Ta det første steget mot ditt eget hjem i Spania</h2>
            <p className={styles.contactCopy}>Du trenger ikke å ha alle detaljene på plass før du kontakter oss. Kanskje har du allerede funnet en bolig du liker, eller kanskje ønsker du bare å lære mer om mulighetene i det spanske innlandet.</p>
            <p className={styles.contactCopy}>Fortell oss litt om dine ønsker og boligplaner, så utforsker vi mulighetene sammen.</p>
          </div>
          <div className={styles.formShell}>
            <ContactForm source="buying-process" requestType="Kjøpsprosess – område, tomt og bolig" />
          </div>
        </div>
      </section>
      <Footer />
    </main>
  );
}
