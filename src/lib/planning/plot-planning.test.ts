import assert from "node:assert/strict";
import { test } from "node:test";
import { getPlotPlanningContext, hasPlanningSource, planningViewerAt } from "./plot-planning";

test("exact municipality and official aliases show municipal references, not parcel rights",()=>{
 const r=getPlotPlanningContext("El Pinós");
 assert.equal(r.references.length,2);
 assert.ok(r.references.every(x=>x.municipality==="Pinoso"));
 assert.equal(r.plotZone,null);
 assert.equal(r.buildabilityEstablished,false);
});
test("no fuzzy text or generic Hondón match",()=>{
 for(const value of ["","Hondón","Pinoso outskirts","Jumilla","Pinoso, Murcia",undefined]){
  assert.equal(hasPlanningSource(value),false);
  assert.equal(getPlotPlanningContext(value).plotZone,null);
 }
});
test("plan proposals never enter municipal source values",()=>{
 for(const value of ["Aspe","Biar","Monóvar","Hondón de los Frailes","Agost"]){
  const r=getPlotPlanningContext(value);
  assert.equal(r.references.length,0);
  assert.ok(r.proposals.length>0);
  assert.ok(r.proposals.every(x=>x.status==="proposal"));
 }
});
test("Nieves zones stay distinct and protected-land prohibition remains visible",()=>{
 const r=getPlotPlanningContext("El Fondó de les Neus");
 assert.equal(r.references.length,4);
 assert.ok(r.references.some(x=>x.residentialUse==="prohibited"));
 assert.ok(r.references.some(x=>x.id==="nieves-montanosa"));
 assert.equal(r.plotZone,null);
});

test("regional viewer keeps zoning layer and marks the actual longitude/latitude",()=>{
 const link=planningViewerAt(38.401234,-1.041234);
 assert.ok(link);
 const url=new URL(link);
 assert.equal(url.origin,"https://visor.gva.es");
 assert.equal(url.searchParams.get("capas"),"spaicv0702_plan_zonificacion");
 assert.equal(url.searchParams.get("zoomXY"),"-1.041234,38.401234,4326,17");
 assert.equal(url.searchParams.get("idioma"),"es");
});
test("missing, swapped, nonnumeric or implausible coordinates never fabricate a plot position",()=>{
 for(const [lat,lng] of [[undefined,undefined],[null,-1],[0,0],[-1,38],[NaN,-1],[38,Infinity],["38",-1],[51,0],[38,90]])assert.equal(planningViewerAt(lat,lng),null);
 assert.ok(planningViewerAt(38.4,0));
});
