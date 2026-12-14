import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatEuro, formatZoning, getPlotArea, matchesPlotArea, plotAnchor, plotRef, plotTown, isPublicPlot, type LandPlot } from "@/lib/planning/plot-listings";
import { loadLandPlots } from "@/lib/realtyflow";
import styles from "./AreaPlots.module.css";

export async function publishedInventory() {
  const plots = await loadLandPlots();
  if (!plots) return null;
  return plots.filter(isPublicPlot).map(plot => ({plot, town:plotTown(plot)}));
}

type Inventory = Awaited<ReturnType<typeof publishedInventory>>;

export function areaInventory(all: Inventory, slug: string) {
  if (!all) return null;
  return all.filter(({town})=>matchesPlotArea(town,slug)).map(({plot})=>plot);
}

export function areaPlotLink(slug:string) {
  return "/tomter?sted=" + encodeURIComponent(slug==="hondon-dalen"?"hondon-dalene":slug);
}

export function AreaPlots({slug,name,plots}:{slug:string;name:string;plots:LandPlot[] | null}) {
  const href=areaPlotLink(slug);
  return <section className={styles.block} id="tomter" aria-labelledby="local-listings">
    <div className={styles.top}>
      <div>
        <p className={styles.eyebrow}>Tomter og nybygg</p>
        <h2 id="local-listings">Tomter i {name}</h2>
      </div>
      {plots && plots.length>0 && <Link prefetch={false} href={href+"#treff"}>
        Se {plots.length===1?"tomten":"alle "+plots.length+" tomtene"} på kart og i liste <ArrowRight size={17}/>
      </Link>}
    </div>
    {plots && plots.length>0 ? <>
      <div className={styles.grid}>
        {plots.slice(0,3).map(plot=>{
          const area=getPlotArea(plot);
          return <Link key={plotAnchor(plot)} prefetch={false} className={styles.plot} href={href+"#"+plotAnchor(plot)}>
            <span>{formatZoning(plot)}</span>
            <h3>{plotRef(plot)}</h3>
            <p>{area>0 ? area.toLocaleString("nb-NO")+" m²" : "Areal ikke oppgitt"}</p>
            <strong>{formatEuro(plot.price)}</strong>
            <span className={styles.more}>Se tomtedetaljer <ArrowRight size={16}/></span>
          </Link>;
        })}
      </div>
      <p className={styles.note}>Pris og tilgjengelighet må bekreftes. Sjekk reguleringsplan, adkomst og vann før du vurderer hva som kan bygges.</p>
    </> : <p className={styles.note}>
      {plots===null ? "Vi får ikke hentet tomtene akkurat nå." : "Vi har ingen publiserte tomter med bekreftet stedstilknytning her akkurat nå."}{" "}
      <Link prefetch={false} href="/tomter">Se hele tomteoversikten →</Link>
    </p>}
  </section>;
}
