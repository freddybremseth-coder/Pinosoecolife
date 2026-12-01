import { NextResponse } from "next/server";
import { getLandPlots } from "@/lib/realtyflow";
import { identifyPlot } from "@/lib/planning/plot-identity";
import { canonicalMunicipality } from "@/lib/planning/plot-planning";
import { parsePlanningPoint, planningQuery, validPlanningPoint } from "@/lib/planning/wfs-point";
export const runtime="nodejs";
export const maxDuration=15;
const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
const cap=2_000_000;
async function boundedJSON(response:Response){
 const length=response.headers.get("content-length");
 if(length&&Number(length)>cap)throw Error("response_limit");
 if(!response.body)throw Error("empty_response");
 const reader=response.body.getReader();
 const decoder=new TextDecoder();
 let total=0,text="";
 try {
  while(true){
   const {done,value}=await reader.read();if(done)break;
   total+=value.byteLength;if(total>cap){await reader.cancel();throw Error("response_limit");}
   text+=decoder.decode(value,{stream:true});
  }
  return JSON.parse(text+decoder.decode());
 } finally {reader.releaseLock();}
}
// Small per-instance concurrency bound; not a distributed rate limiter.
let pending=0;
export async function GET(request:Request){
 if(process.env.PLANNING_WFS_ENABLED!=="true")return reply({status:"disabled"},503);
 if(pending>=3)return reply({status:"busy"},429);
 const url=new URL(request.url);
 const id=url.searchParams.get("plotId");
 if(!id||!/^[-A-Za-z0-9_]{1,120}$/.test(id))return reply({status:"invalid_plot"},400);
 pending++;
 try {
  const plots=await getLandPlots();
  // Explicit publication is required here even if older public cards allow an absent flag.
  const matches=plots.filter(p=>p.id===id&&p.website_published===true);
  if(matches.length!==1)return reply({status:"not_found"},404);
  const plot=matches[0];
  const inactive=/\b(sold|solgt|vendido|vendida|reserved|reservado|reservada|reservert|kjøpt|on hold|on_hold)\b/i;
  if(inactive.test([plot.plot_number,plot.plotNumber,plot.notes,plot.location].filter(Boolean).join(" ")))return reply({status:"not_found"},404);
  const identity=identifyPlot(plot);
  if(typeof plot.lat!=="number"||typeof plot.lng!=="number"||!identity.municipality)return reply({status:"missing_identity"},422);
  const point={lat:plot.lat,lng:plot.lng};
  if(!validPlanningPoint(point))return reply({status:"outside_query_bounds"},422);
  const response=await fetch(planningQuery(point),{headers:{Accept:"application/json, application/geo+json"},redirect:"error",signal:AbortSignal.timeout(7000),next:{revalidate:86400}});
  if(!response.ok||!/(application\/(?:geo\+)?json)/i.test(response.headers.get("content-type")||""))return reply({status:"upstream_unavailable"},502);
  const result=parsePlanningPoint(await boundedJSON(response),point);
  if(result.observation&&canonicalMunicipality(result.observation.municipality)!==canonicalMunicipality(identity.municipality))return reply({status:"municipality_mismatch",coverage:"point_only",buildabilityEstablished:false},422);
  return reply({...result,plotId:id,point,observedAt:new Date().toISOString(),source:"Institut Cartogràfic Valencià",sourceDataset:"https://dadesobertes.gva.es/es/dataset/planeamiento-urbanistico-de-la-comunitat-valenciana-zonificacion-urbanistica"});
 } catch {
  return reply({status:"upstream_unavailable"},502);
 } finally {pending--;}
}
