import assert from "node:assert/strict";
import {test} from "node:test";
import {cleanReference,identifyPlot} from "./plot-identity";
import {getPlotPlanningContext} from "./plot-planning";
test("KML title in municipality field and labelled rural reference resolve municipal context",()=>{
 const r=identifyPlot({municipality:"Pinoso 6 / 224",notes:"Cadastral Number: 03105A006002240000WU"});
 assert.equal(r.municipality,"Pinoso");assert.equal(r.municipalityBasis,"reference_prefix");assert.equal(r.parcelReference,"03105A00600224");
 assert.equal(getPlotPlanningContext(r.municipality??undefined).references.length,2);
 assert.equal(r.buildabilityEstablished,false);
});
test("urban reference is recognized without treating first digits as municipality code",()=>{
 const r=identifyPlot({municipality:"ALENDA GOLF",notes:"Cadastral Number: 2986402YH0428N0001MD"});
 assert.equal(r.displayReference,"2986402YH0428N0001MD");assert.equal(r.municipality,null);assert.equal(r.parcelReference,"2986402YH0428N");
});
test("conflicting municipality or invalid explicit reference blocks selection",()=>{
 const r=identifyPlot({municipality:"Aspe",cadastral_reference:"03105A006002240000WU"});
 assert.equal(r.municipalityBasis,"conflict");assert.equal(r.municipality,null);assert.equal(r.displayReference,null);
 assert.equal(identifyPlot({municipality:"Pinoso",catastro_ref:"bad"}).parcelReference,null);
});
test("one label on multiple parcel listing does not establish full advertised parcel",()=>{
 const r=identifyPlot({notes:"11.827m2 50.000€ (dos parcelas) Cadastral Number: 03105A029003110000WG"});
 assert.equal(r.municipality,"Pinoso");assert.equal(r.parcelReference,null);assert.equal(r.needsParcelReview,true);
 const split=identifyPlot({plot_number:"26 / 205 - porción 3",catastro_ref:"03105A026002050000AB"});
 assert.equal(split.parcelReference,null);
});
test("multiple explicit or labelled identifiers are not collapsed",()=>{
 const r=identifyPlot({notes:"Cadastral Number: 03105A006002240000WU; Cadastral Number: 03105A006002400000WT"});
 assert.equal(r.references.length,2);assert.equal(r.parcelReference,null);assert.equal(r.displayReference,null);
});
test("unlabelled free text, unknown rural code and invalid reference formats stay unresolved",()=>{
 assert.equal(identifyPlot({notes:"Another plot 03105A006002240000WU"}).referenceSource,"missing");
 assert.equal(identifyPlot({catastro_ref:"30022A006002240000WU"}).municipality,null);
 assert.equal(cleanReference("garbage 03105A006002240000WU"),null);
});

test("Villena listing from rural reference resolves municipal source and search identity",()=>{
 const r=identifyPlot({municipality:"",plot_number:"Parcela 51 / 188",notes:"12.370 m²  40.000€  Cadastral number: 03140A051001880000WH"});
 assert.equal(r.municipality,"Villena");assert.equal(r.municipalityBasis,"reference_prefix");assert.equal(r.parcelReference,"03140A05100188");assert.ok(getPlotPlanningContext(r.municipality??undefined).references.length>0);assert.equal(r.buildabilityEstablished,false);
});
