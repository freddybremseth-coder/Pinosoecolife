"use client";
import {useEffect,useRef,useState} from "react";
import type {PlanningObservation,Point} from "@/lib/planning/wfs-point";
import styles from "./PlotPlanningInformation.module.css";

type Reply={status:string;observation?:PlanningObservation|null;point?:Point;observedAt?:string;plotId?:string};
const messages:Record<string,string>={
 disabled:"Kartoppslaget er ikke aktivert ennå.",
 busy:"Kartoppslaget er opptatt. Prøv senere.",
 not_found:"Tomten er ikke tilgjengelig for punktoppslag.",
 missing_identity:"Registrert kommune eller kartposisjon mangler.",
 outside_query_bounds:"Kartposisjonen ligger utenfor søkeområdet. Murcia har egne plankilder.",
 upstream_unavailable:"Karttjenesten kunne ikke gi et lesbart svar.",
 municipality_mismatch:"Kommunen i kartdataene avviker fra tomteregisteret. Må undersøkes manuelt.",
 ambiguous:"Flere soner, ufullstendig svar eller punkt ved sonegrense. Må undersøkes manuelt.",
 no_match:"Ingen entydig kartobservasjon. Dette betyr ikke at tomten er uten regulering.",
 invalid_response:"Kartdataene hadde et uventet format. Ingen konklusjon kan trekkes.",
};
export function PlotPlanningPoint({plotId}:{plotId:string}){
 const [data,setData]=useState<Reply|null>(null);
 const [busy,setBusy]=useState(false);
 const request=useRef<AbortController|null>(null);
 useEffect(()=>()=>request.current?.abort(),[]);
 async function lookup(){
  request.current?.abort();
  const controller=new AbortController();request.current=controller;setBusy(true);setData(null);
  try{
   const res=await fetch("/api/planning/point?plotId="+encodeURIComponent(plotId),{signal:controller.signal,cache:"no-store"});
   const body:Reply=await res.json();
   if(controller.signal.aborted)return;
   setData(body.status==="point_observation"&&body.plotId!==plotId?{status:"invalid_response"}:body);
  }catch{if(!controller.signal.aborted)setData({status:"upstream_unavailable"});}
  finally{if(!controller.signal.aborted)setBusy(false);}
 }
 return <div className={styles.reference}>
  <h3>Reguleringsoppslag ved kartmarkøren (pilot)</h3>
  <p className={styles.note}>Oppslaget gjelder ett registrert punkt, ikke hele Catastro-parsellen. Det fastsetter ikke kommunal detaljsone eller byggekvote.</p>
  <button type="button" className={styles.lookupButton} disabled={busy} onClick={()=>void lookup()}>{busy?"Henter kartopplysninger …":"Sjekk reguleringskartet"}</button>
  <div aria-live="polite">
   {data?.status==="point_observation"&&data.observation?<><dl className={styles.facts}>
    <div><dt>Kommune i kartet</dt><dd>{data.observation.municipality}</dd></div>
    <div><dt>Arealtype</dt><dd>{data.observation.landClass}</dd></div>
    <div><dt>Regional sone</dt><dd>{data.observation.zone}</dd></div>
    <div><dt>Planreferanse</dt><dd>{data.observation.expediente}</dd></div>
   </dl><p>{data.observation.plan} · {data.observation.description}</p>
   <p className={styles.note}>Kilde: Institut Cartogràfic Valencià. Oppslag {data.observedAt?.slice(0,10)}. {data.point&&"Punkt: "+data.point.lat+", "+data.point.lng}. Kartets oppdateringsdato og hele parsellens sonedekning er ikke kontrollert. Ingen automatisk kobling til kommunale byggekvoter.</p></>:data&&<p className={styles.note}>{messages[data.status]||"Oppslaget kunne ikke verifiseres."}</p>}
  </div>
 </div>;
}
