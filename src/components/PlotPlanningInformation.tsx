import { getPlotPlanningContext, PLANNING_DATASET, PLANNING_VIEWER, RULE_SNAPSHOT } from "@/lib/planning/plot-planning";
import { resolveParcelReference, parcelGeometryQuery } from "@/lib/planning/catastro-parcel";
import { SIGPAC_VIEWER, PATFOR_DATASET, ruralSigpacSearchFields } from "@/lib/planning/sigpac-search";
import { PlotPlanningPoint } from "./PlotPlanningPoint";
import type { BuildingRule } from "@/lib/planning/planning-rule-types";
import styles from "./PlotPlanningInformation.module.css";

const format=(v:number|null,unit="")=>v===null?"Ikke avklart":v.toLocaleString("nb-NO",{maximumFractionDigits:2})+unit;
function RuleReference({rule}:{rule:BuildingRule}){
 return <li className={styles.reference}>
  <strong>{rule.zone}</strong>
  <span className={styles.kind}>{rule.land==="rustic"?"Rústico / SNU":"Urbano"}</span>
  {rule.residentialUse==="prohibited"?<p>Kildedokumentet angir forbud mot ordinær ny bolig i denne sonen. Gjeldende plan og tomtens sone må bekreftes.</p>:<dl className={styles.facts}>
   <div><dt>{rule.parcelScope==="new_division"?"Min. ved ny deling":"Min. i kilden"}</dt><dd>{format(rule.minimum," m²")}</dd></div>
   <div><dt>Bygningsdekning</dt><dd>{format(rule.occupancy===null?null:rule.occupancy*100," %")}</dd></div>
   <div><dt>Edificabilidad</dt><dd>{format(rule.floorRatio," m²/m²")}</dd></div>
   <div><dt>Etasjer</dt><dd>{format(rule.floors)}</dd></div>
   <div><dt>Høyde</dt><dd>{format(rule.height," m")}</dd></div>
   {rule.minFrontageM!==undefined&&<div><dt>Tomtefront</dt><dd>{format(rule.minFrontageM," m")}</dd></div>}
  </dl>}
  <p className={styles.note}>Kjeller, basseng, garasje, pergola, terrasser, byggegrenser og andre vilkår må avklares for den konkrete sonen og prosjektet.</p>
  <a href={rule.source} target="_blank" rel="noopener noreferrer">Se plandokument · {rule.article}</a>
 </li>;
}
export function PlotPlanningInformation({municipality,catastroRef,lat,lng,plotId,lookupEnabled=false,parcelReferences=[],parcelNeedsReview=false,municipalityBasis="unresolved",recordedMunicipality}:{municipality?:string;catastroRef?:string;lat?:number;lng?:number;plotId?:string;lookupEnabled?:boolean;parcelReferences?:readonly unknown[];parcelNeedsReview?:boolean;municipalityBasis?:"recorded_name"|"reference_prefix"|"conflict"|"unresolved";recordedMunicipality?:string}){
 const context=getPlotPlanningContext(municipality);
 const parcel=resolveParcelReference(parcelReferences);
 const sigpac=parcelNeedsReview?null:ruralSigpacSearchFields(parcel.reference);
 const validPosition=typeof lat==="number"&&typeof lng==="number"&&Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=-90&&lat<=90&&lng>=-180&&lng<=180&&!(lat===0&&lng===0);
 return <details className={styles.panel}>
  <summary>Regulering og byggemuligheter <span>Tomtesone ikke bekreftet</span></summary>
  <div className={styles.body}>
   <p className={styles.intro}>Vi viser kommunalt kildemateriale basert på registrert kommunenavn eller en kommuneindikasjon fra Catastro-referansen. Dette er ikke et oppslag på tomtens faktiske reguleringssone, og tallene nedenfor er ikke tomtens byggekvote.</p>
   <dl className={styles.facts}>
    <div><dt>Kommunekandidat</dt><dd>{context.municipality||"Ikke avklart"}</dd></div>
    <div><dt>Reguleringssone for tomten</dt><dd>Ikke bekreftet</dd></div>
    {catastroRef&&<div><dt>Catastro-referanse</dt><dd>{catastroRef}</dd></div>}
    {validPosition&&<div><dt>Registrert kartposisjon</dt><dd>{lat!.toFixed(6)}, {lng!.toFixed(6)}</dd></div>}
   </dl>
   <p className={styles.note}>{municipalityBasis==="reference_prefix"?"Kommunekandidat fra landlig Catastro-referanse; identitet må bekreftes.":municipalityBasis==="conflict"?"Motstridende referanser eller kommunedata – kildeprofil er ikke valgt.":municipalityBasis==="recorded_name"?"Eksakt registrert kommunenavn; tomtens sone er fortsatt uavklart.":"Kommunen er ikke identifisert."}{recordedMunicipality&&" Opprinnelig felt: "+recordedMunicipality}</p>{parcelNeedsReview&&<p className={styles.note}>Parsellomfang må avklares (manglende/ulike referanser, eller mulig del av/flere parseller). Ingen samlet tomtegeometri er fastslått.</p>}
   <div className={styles.links}><a href={PLANNING_VIEWER} target="_blank" rel="noopener noreferrer">Åpne regionalt reguleringskart (Valencia)</a><a href={PLANNING_DATASET} target="_blank" rel="noopener noreferrer">Offisielt datasett</a></div>
   <p className={styles.note}>Bruk referansen og kartposisjonen til å lokalisere tomten. Kartet gjelder Comunitat Valenciana, ikke Murcia, og har informativ status. Catastro viser registrerte eiendomsgrenser, ikke byggerett.</p>
   <div className={styles.reference}>
    <h3>Registrert landbruksbruk og skogsareal</h3>
    <div className={styles.links}><a href={SIGPAC_VIEWER} target="_blank" rel="noopener noreferrer">Åpne SIGPAC</a><a href={PATFOR_DATASET} target="_blank" rel="noopener noreferrer">PATFOR · Valencia</a></div>
    {sigpac&&<dl className={styles.facts}><div><dt>Provincia / Municipio</dt><dd>{sigpac.province} / {sigpac.municipality}</dd></div><div><dt>Polígono / Parcela</dt><dd>{sigpac.polygon} / {sigpac.parcel}</dd></div></dl>}
    <p className={styles.note}>{sigpac?"Bruk søkefeltene i SIGPAC, og kontroller agregado, zona og alle recintos.":"Søk etter eiendommen i SIGPAC og bekreft riktig parsell."} PATFOR gjelder Comunitat Valenciana og har informativ status. Registrert landbruksbruk og skogkart må vurderes separat fra kommunal regulering, vannrett og byggerett. Ingen automatisk klassifisering.</p>
   </div>
   {lookupEnabled&&<div className={styles.reference}>
    <h3>Parsellgrense fra Catastro (pilot)</h3>
    {parcel.status==="single"&&parcel.reference?<><p>Registrert parsellreferanse: {parcel.reference}</p><a href={parcelGeometryQuery(parcel.reference)} target="_blank" rel="noopener noreferrer">Hent GML-grense fra Catastro</a><p className={styles.note}>Eksternt dokumentoppslag. Filens faktiske referanse, geometri, areal og forhold til den annonserte tomten må verifiseres før kartanalyse. Ingen automatisk arealoverføring.</p></>:<p className={styles.note}>{parcel.status==="conflict"?"Ulike parsellreferanser i tomteregisteret – må avklares.":parcel.status==="invalid"?"Referanseformat må kontrolleres.":"En entydig parsellreferanse for oppslaget mangler eller omfanget må gjennomgås."}</p>}
   </div>}
   {lookupEnabled&&validPosition&&plotId&&municipality&&<PlotPlanningPoint key={plotId} plotId={plotId}/>}
   {context.references.length>0?<><h3>Kommunale kildeverdier – soner må avklares</h3><ul className={styles.references}>{context.references.map(r=><RuleReference key={r.id} rule={r}/>)}</ul></>:<p>Ingen ordinære kommunale kildeprofiler registrert for denne kommunen. Vi beregner ikke byggekapasitet fra en antatt standardprosent.</p>}
   {context.proposals.length>0&&<><h3>Planforslag / ikke verifisert vedtak</h3><p className={styles.note}>Disse dokumentene kan ikke brukes som gjeldende byggekvoter.</p><ul className={styles.references}>{context.proposals.map(r=><li key={r.id} className={styles.reference}><strong>{r.zone}</strong><p>Vedtaksstatus og faktisk anvendelse må avklares.</p><a href={r.source} target="_blank" rel="noopener noreferrer">Se planmateriale · {r.article}</a></li>)}</ul></>}
   <p className={styles.note}>Kilderegister: {RULE_SNAPSHOT}. Senere planendringer og tomtens faktiske sone må kontrolleres av kommunen / fagperson. Ingen byggbarhet er bekreftet.</p>
  </div>
 </details>;
}
