import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ecoLifeAreas, getEcoLifeArea, areaGuidePath } from "@/lib/ecolife-areas";
import EcoLifeAreaPage, { areaGuideMetadata } from "./AreaGuide";

type Params = { region: string };

function resolveArea(region: string) {
  const area = getEcoLifeArea(region === "hondon-dalen" ? "hondon-dalene" : region);
  return area && areaGuidePath(area.slug) === "/omrader/" + region ? area : null;
}

export function generateStaticParams() {
  return ecoLifeAreas.map(area => ({ region: areaGuidePath(area.slug).split("/").pop()! }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const area = resolveArea((await params).region);
  if (!area) return { title: "Område ikke funnet", robots: { index: false, follow: false } };
  return areaGuideMetadata({ params: Promise.resolve({ slug: area.slug }) });
}

export default async function RegionPage({ params }: { params: Promise<Params> }) {
  const area = resolveArea((await params).region);
  if (!area) notFound();
  return <EcoLifeAreaPage params={Promise.resolve({ slug: area.slug })} />;
}
