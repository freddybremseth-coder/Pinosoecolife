import assert from "node:assert/strict";
import {test} from "node:test";
import {extractPlotUtilities} from "./plot-utilities";
const profile=(notes:string,extra={})=>extractPlotUtilities({source:"kml",notes,water:false,electricity:false,road_access:false,...extra});
const labels=(p:ReturnType<typeof profile>,kind:"water"|"electricity"|"access")=>p[kind].map(x=>x.label);
test("irrigation and purification do not become potable connection; possible grid remains possible",()=>{
 const p=profile("26.000 euros - 20.095 m2 Incluimos: Agua de riego + sistema de potabilización de agua potable Luz: puede ser que sí, habrá que hacer las peticiones + nosotros les incluimos las placas solares con las baterías necesarias.");
 assert.deepEqual(labels(p,"water"),["Vanningsvann oppgitt","Vannrensingssystem oppgitt inkludert"]);
 assert.deepEqual(labels(p,"electricity"),["Strømtilkobling kan være mulig","Solcelleanlegg oppgitt inkludert","Batterier oppgitt inkludert"]);
});
test("no grid and included solar are independent statements",()=>{
 const p=profile("Incluimos: Agua de riego + sistema de potabilización de agua potable No tiene luz eléctrica y nosotros les incluimos las placas solares con las baterías necesarias.");
 assert.ok(labels(p,"electricity").includes("Nettstrøm oppgitt ikke tilgjengelig"));
 assert.ok(labels(p,"electricity").includes("Solcelleanlegg oppgitt inkludert"));
 assert.equal(p.electricity.some(x=>x.state==="reported"),false);
});
test("joint utility ok is reported not confirmed connected",()=>{
 const p=profile("Luz + Agua: ok");
 assert.equal(p.water[0].state,"reported");assert.equal(p.electricity[0].state,"reported");
 assert.match(p.electricity[0].label,/ikke bekreftet/);
});
test("tentative potable and grid separate from irrigation",()=>{
 const p=profile("Luz: posible Agua potable: posible Agua de riego: sí");
 assert.ok(labels(p,"water").includes("Drikkevann kan være mulig"));
 assert.ok(labels(p,"water").includes("Vanningsvann oppgitt"));
 assert.deepEqual(labels(p,"electricity"),["Strømtilkobling kan være mulig"]);
});
test("explicit connected grid and two water supplies",()=>{
 const p=profile("Agua de riego + agua potable Tiene luz eléctrica y también incluimos las placas solares con las baterías necesarias");
 assert.ok(labels(p,"water").includes("Drikkevann oppgitt"));
 assert.ok(labels(p,"water").includes("Vanningsvann oppgitt"));
 assert.ok(labels(p,"electricity").includes("Strøm oppgitt tilgjengelig (tilkobling ikke bekreftet)"));
 assert.deepEqual(labels(profile("luz conectada"),"electricity"),["Strømtilkobling oppgitt etablert"]);
});
test("water at boundary, existing well, unavailable and possible are distinct",()=>{
 assert.ok(labels(profile("Agua en el lindero"),"water").includes("Vann ved tomtegrensen oppgitt"));
 assert.ok(labels(profile("Egen brønn"),"water").includes("Egen brønn oppgitt"));
 assert.ok(labels(profile("No hay agua"),"water").includes("Vann oppgitt utilgjengelig / ikke mulig"));
 assert.ok(labels(profile("Pozo propio posible"),"water").includes("Egen brønn kan være mulig"));
 assert.ok(labels(profile("Sin pozo propio"),"water").includes("Egen brønn oppgitt utilgjengelig"));
 assert.equal(labels(profile("Agua en parcela"),"water").some(s=>s.includes("tomtegrensen")),false);
});
test("no source claim leaves false booleans unknown; true structured is still reported",()=>{
 const p=profile("12.370 m² 40.000€ Cadastral number: 03140A051001880000WH");
 assert.deepEqual(p.water,[]);assert.deepEqual(p.electricity,[]);assert.deepEqual(p.access,[]);
 assert.equal(profile("",{water:true}).water[0].state,"reported");
 assert.equal(profile("no tiene luz eléctrica",{electricity:true}).electricity.some(x=>x.state==="review"),true);
});
test("combined possible utilities stay tentative and addresses do not imply road access",()=>{
 const p=profile("3 parcelas a segregar, agua y luz posible");
 assert.equal(p.water[0].state,"possible");assert.equal(p.electricity[0].state,"possible");
 assert.deepEqual(profile("Parcela CL CAMINO DE LOS LAGOS 13").access,[]);
});
