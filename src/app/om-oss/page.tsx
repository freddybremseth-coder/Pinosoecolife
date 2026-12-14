import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import styles from "./team.module.css";

const base = "https://www.pinosoecolife.com";
const description = "Møt Andrea, Freddy, Erlend og Anna i Pinoso Eco Life. Vi hjelper deg å utforske hverdagen, velge område og vurdere tomt og nybygg i innlandet i Spania.";

export const metadata: Metadata = {
  title:"Om oss – møt teamet",
  description,
  alternates:{canonical:"/om-oss"},
  openGraph:{title:"Om oss | Pinoso Eco Life", description, url:base+"/om-oss", images:["/assets/areas.jpg"]},
};

const team = [
  {
    key:"andrea", initials:"AK", name:"Andrea Thorsnes Karlsen", role:"Boligrådgivning, markedsføring og kundereise",
    story:"Hva trenger vi i nærheten på en helt vanlig ukedag? Da Andrea og familien skulle velge et sted å bo i Spania, ble det spørsmålet avgjørende. Etter mange opphold i San Javier falt valget på en tomt utenfor Aspe, med utsikt over vinmarker og olivenlunder.",
    work:"Andrea kjenner prosessen både som kjøper og rådgiver. Hun hjelper deg å sortere ønsker, sammenligne områder og se hvilke valg du kan ta når du bygger nytt. Hun har også ansvar for kommunikasjonen vår.",
    href:"/livet-i-innlandet/aspe", link:"Bli kjent med Aspe",
  },
  {
    key:"freddy", initials:"FB", name:"Freddy Bremseth", role:"Grunnlegger og eiendomsrådgiver",
    story:"Freddy har startet selskapene, utviklet konseptet for Pinoso Eco Life og fått på plass avtalene med samarbeidspartnerne våre. Fra utleie i Quesada og hverdagen i Benidorm til olivengården Doña Anna i Biar kjenner Freddy flere sider av livet på Costa Blanca. På gården har han og Anna fått erfare hva det innebærer å ta vare på en stor eiendom.",
    work:"Når du vurderer tomt eller nybygg, spør Freddy først hva du vil bruke plassen til. Han følger opp visninger, går gjennom budsjettet med deg og peker på hva som må avklares med kommune, arkitekt og advokat.",
    href:"/om-freddy", link:"Les Freddys historie",
  },
  {
    key:"erlend", initials:"EK", name:"Erlend Thorsnes Karlsen", role:"Strateg for SEO, AEO og GEO",
    story:"Et søk etter en tomt starter ofte med et praktisk spørsmål. Hvor mye av tomten kan huset dekke? Hva må kommunen bekrefte? Erlend arbeider med å gjøre svarene enkle å finne og forstå.",
    work:"Han har ansvar for søkestrategi, struktur på nettsidene og synlighet i søkemotorer, svartjenester og KI-søk. Det innebærer blant annet å knytte områdeguider, tomter og fagstoff sammen.",
    href:"/omrader", link:"Utforsk områdeguidene",
  },
  {
    key:"anna", initials:"AB", name:"Anna Bremseth", role:"Økonomi, regnskap og kvalitetskontroll",
    story:"Hva er inkludert i et prisoverslag, og hvilke poster gjenstår? Anna har ansvar for økonomi, oppfølging av regnskapet og kontroll med kostnadene i Pinoso Eco Life.",
    work:"Hun arbeider med kvalitetssikring og internkontroll. Sammen med Freddy står hun også bak Doña Anna i Biar, der de deler erfaringer fra hverdagen i olivenlunden.",
    href:"https://www.donaanna.com/livet-pa-landet", link:"Besøk olivengården i Biar",
  },
];

export default function AboutPage() {
  const url=base+"/om-oss";
  const schema={
    "@context":"https://schema.org", "@type":"AboutPage", url, name:"Om Pinoso Eco Life", description, inLanguage:"nb-NO",
    about:{"@type":"Organization","@id":base+"/#organization",name:"Pinoso Eco Life",
      member:team.map(({key,name,role})=>({"@type":"Person",name,jobTitle:role,
        "@id":key==="freddy"?"https://www.freddybremseth.com/#person":url+"#"+key}))},
  };
  return <main>
    <SiteHeader/>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema)}}/>
    <section className={styles.hero}>
      <div>
        <p>Om oss · Pinoso Eco Life</p>
        <h1>Vi er fire som kjenner innlandet fra ulike sider.</h1>
        <span>Vil du gå til torget om morgenen eller se ut over dine egne oliventrær? Fortell oss hvordan du vil leve, så utforsker vi områdene, tomtene og boligene sammen med deg.</span>
      </div>
    </section>
    <section className={styles.grid} aria-label="Teamet i Pinoso Eco Life">
      {team.map(person=><article key={person.key} id={person.key}>
        <div className={styles.initials} aria-hidden="true">{person.initials}</div>
        <h2>{person.name}</h2>
        <strong>{person.role}</strong>
        <p>{person.story}</p>
        <p>{person.work}</p>
        <Link href={person.href}>{person.link} <ArrowRight size={17}/></Link>
      </article>)}
    </section>
    <section className={styles.contact}>
      <h2>Hva ønsker du deg i Spania?</h2>
      <Link href="/selvforsynt-liv/planlegger">Lag din egen plan <ArrowRight size={17}/></Link>
      <Link href="/#kontakt">Snakk med oss <ArrowRight size={17}/></Link>
    </section>
    <Footer/>
  </main>;
}
