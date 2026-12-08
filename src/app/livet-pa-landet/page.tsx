import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { Footer } from "@/components/Footer";
import { SocialFeed } from "@/components/SocialFeed";
export const metadata: Metadata = { title:"Livet på landet", description:"Følg PinosoEcoLife og Doña Anna: bolig, gårdsliv, oliven og selvforsyning i det spanske innlandet.", alternates:{canonical:"/livet-pa-landet"} };
export default async function Page({searchParams}:{searchParams:Promise<{source?:string}>}) {
  const {source} = await searchParams;
  const filter = source === "donaanna" || source === "pinosoecolife" ? source : undefined;
  return <main><SiteHeader/><section style={{maxWidth:1000,margin:"auto",padding:"64px 24px 24px"}}>
    <h1>Livet på landet i Spania</h1><p>Følg boliger, olivengården og en mer selvforsynt hverdag.</p>
    <nav aria-label="Filtrer innlegg" style={{display:"flex",gap:20,flexWrap:"wrap"}}>
    <Link href="/livet-pa-landet" aria-current={!filter?"page":undefined}>Alle innlegg</Link>
    <Link href="?source=pinosoecolife" aria-current={filter==="pinosoecolife"?"page":undefined}>PinosoEcoLife</Link>
    <Link href="?source=donaanna" aria-current={filter==="donaanna"?"page":undefined}>Doña Anna</Link></nav></section>
    <SocialFeed source={filter}/><Footer/></main>;
}
