import { getPlotPlanningContext, PLANNING_DATASET, PLANNING_VIEWER, planningViewerAt, RULE_SNAPSHOT } from "@/lib/planning/plot-planning";
import { ruralSigpacSearchFields, SIGPAC_VIEWER, PATFOR_DATASET } from "@/lib/planning/sigpac-search";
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
export function PlotPlanningInformation({municipality,catastroRef,lat,lng,parcelReference,municipalityBasis="recorded_name",needsParcelReview=false,recordedMunicipality,reportedZoning,sourceZoning}:{recordedMunicipality?:string;reportedZoning?:string;sourceZoning?:string;municipality?:string;catastroRef?:string;lat?:number;lng?:number;parcelReference?:string|null;municipalityBasis?:"recorded_name"|"reference_prefix"|"conflict"|"unresolved";needsParcelReview?:boolean}){
 const context=getPlotPlanningContext(municipality);
 const viewer=planningViewerAt(lat,lng);
 const registered=recordedMunicipality?.trim();
 const zoning=reportedZoning?.trim();
 const textZoning=sourceZoning?.trim();
 const sigpac=ruralSigpacSearchFields(parcelReference??null);
 const validPosition=typeof lat==="number"&&typeof lng==="number"&&Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=-90&&lat<=90&&lng>=-180&&lng<=180&&!(lat===0&&lng===0);
 return <details className={styles.panel}>
  <summary>Regulering og byggemuligheter <span>{zoning||textZoning?`${zoning||textZoning} · oppgitt`:"Tomtesone ikke bekreftet"}</span></summary>
  <div className={styles.body}>
   <p className={styles.intro}>Vi viser kommunalt kildemateriale for registrert eller Catastro-indikert kommune. Dette er ikke et oppslag på tomtens faktiske reguleringssone, og tallene nedenfor er ikke tomtens byggekvote.</p>
   <h3>Kommune og regulering</h3>
   <dl className={styles.facts}>
    <div><dt>Kommune</dt><dd>{context.municipality||"Ikke avklart"}{municipalityBasis==="reference_prefix"&&<small> · fra Catastro-referanse</small>}</dd></div>
    {registered&&registered!==context.municipality&&<div><dt>Registrert kommunenavn</dt><dd>{registered} · fra tomteregister</dd></div>}
    <div><dt>Oppgitt regulering</dt><dd>{zoning||textZoning||"Ikke oppgitt"}{(zoning||textZoning)&&<small> · {zoning?"tomteregister":"annonsetekst"} (ikke verifisert)</small>}</dd></div>
    {zoning&&textZoning&&zoning.toLocaleLowerCase("nb-NO")!==textZoning.toLocaleLowerCase("nb-NO")&&<div><dt>Regulering omtalt i annonsetekst</dt><dd>{textZoning} · må sammenholdes med registrert felt</dd></div>}
    <div><dt>Offentlig reguleringssone for tomten</dt><dd>Ikke bekreftet</dd></div>
    <div><dt>Kommunalt kildemateriale</dt><dd>{context.references.length?context.references.length+" kildeprofiler": "Ingen kildeprofiler"}{context.proposals.length>0&&" · "+context.proposals.length+" planforslag / ikke verifisert vedtak"}</dd></div>
    {catastroRef&&<div><dt>Catastro-referanse</dt><dd>{catastroRef}</dd></div>}
    {validPosition&&<div><dt>Registrert kartposisjon</dt><dd>{lat!.toFixed(6)}, {lng!.toFixed(6)}</dd></div>}
   </dl>
   {municipalityBasis==="conflict"&&<p className={styles.note}>Motstridende kommune- eller referanseopplysninger. Må avklares.</p>}
   {needsParcelReview&&<p className={styles.note}>Kontroller om annonsen gjelder hele én parsell, flere parseller eller en del av en parsell.</p>}
   <div className={styles.links}><a href={viewer||PLANNING_VIEWER} target="_blank" rel="noopener noreferrer">{viewer?"Åpne reguleringskart ved tomten (Valencia)":"Åpne regionalt reguleringskart (Valencia)"}</a><a href={PLANNING_DATASET} target="_blank" rel="noopener noreferrer">Offisielt datasett</a></div>
   <p className={styles.note}>{viewer?"Kartet åpnes på registrert kartposisjon. Markøren er ikke en bekreftet parsellgrense.":"Gyldig kartposisjon for direkte zoom mangler; bruk referansen til å søke manuelt."} Kartet gjelder Comunitat Valenciana, ikke Murcia, og har informativ status. Catastro viser registrerte eiendomsgrenser, ikke byggerett.</p>
   <div className={styles.reference}>
    <h3>Landbruksbruk og skogkart</h3>
    <div className={styles.links}><a href={SIGPAC_VIEWER} target="_blank" rel="noopener noreferrer">Åpne SIGPAC</a><a href={PATFOR_DATASET} target="_blank" rel="noopener noreferrer">PATFOR · Valencia</a></div>
    {sigpac&&<dl className={styles.facts}><div><dt>Provincia / Municipio</dt><dd>{sigpac.province} / {sigpac.municipality}</dd></div><div><dt>Polígono / Parcela</dt><dd>{sigpac.polygon} / {sigpac.parcel}</dd></div></dl>}
    <p className={styles.note}>Kontroller riktig parsell, agregado, zona og alle recintos i SIGPAC. PATFOR gjelder Comunitat Valenciana og har informativ status. Registrert landbruksbruk og skogkart må vurderes separat fra kommunal regulering, vannrett og byggerett. Ingen automatisk klassifisering.</p>
   </div>
   {context.references.length>0?<><h3>Kommunale kildeverdier – soner må avklares</h3><ul className={styles.references}>{context.references.map(r=><RuleReference key={r.id} rule={r}/>)}</ul></>:<p>Ingen ordinære kommunale kildeprofiler registrert for denne kommunen. Vi beregner ikke byggekapasitet fra en antatt standardprosent.</p>}
   {context.proposals.length>0&&<><h3>Planforslag / ikke verifisert vedtak</h3><p className={styles.note}>Disse dokumentene kan ikke brukes som gjeldende byggekvoter.</p><ul className={styles.references}>{context.proposals.map(r=><li key={r.id} className={styles.reference}><strong>{r.zone}</strong><p>Vedtaksstatus og faktisk anvendelse må avklares.</p><a href={r.source} target="_blank" rel="noopener noreferrer">Se planmateriale · {r.article}</a></li>)}</ul></>}
   <p className={styles.note}>Kilderegister: {RULE_SNAPSHOT}. Senere planendringer og tomtens faktiske sone må kontrolleres av kommunen / fagperson. Ingen byggbarhet er bekreftet.</p>
  </div>
 </details>;
}
