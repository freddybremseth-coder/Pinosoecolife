import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { SocialFeed } from "@/components/SocialFeed";
import styles from "./social.module.css";
export const metadata: Metadata = { title:"Livet på landet", description:"Følg PinosoEcoLife og Doña Anna: bolig, gårdsliv, oliven og selvforsyning i det spanske innlandet.", alternates:{canonical:"/livet-pa-landet"} };
export default async function Page({searchParams}:{searchParams:Promise<{source?:string;page?:string}>}) {
  const {source,page:rawPage} = await searchParams;
  const parsed=Number(rawPage||1);
  const page=Number.isSafeInteger(parsed)&&parsed>=1&&parsed<=100?parsed:1;
  const filter = source === "donaanna" || source === "pinosoecolife" ? source : undefined;
  return <main><SiteHeader/><section className={styles.hero}><div className={styles.inner}>
    <p className={styles.eyebrow}>PinosoEcoLife × Doña Anna</p>
    <h1>Livet på landet i Spania</h1><p className={styles.lead}>To merkevarer. Én lidenskap for livet i innlandet. Følg boligprosjektene, olivengården og en mer selvforsynt hverdag.</p>
    </div></section><nav aria-label="Filtrer innlegg" className={styles.filters}>
    <Link href="/livet-pa-landet" aria-current={!filter?"page":undefined}>Alle innlegg</Link>
    <Link href="?source=pinosoecolife" aria-current={filter==="pinosoecolife"?"page":undefined}>PinosoEcoLife</Link>
    <Link href="?source=donaanna" aria-current={filter==="donaanna"?"page":undefined}>Doña Anna</Link></nav>
    <SocialFeed source={filter} page={page}/><section className={styles.related}><h2>Utforsk mer av livet i innlandet</h2><Link href="/livet-i-innlandet">Livet i innlandet</Link><Link href="/selvforsynt-liv">Selvforsynt liv</Link><a href="https://www.donaanna.com/">Besøk Doña Anna</a></section><Footer/></main>;
}
