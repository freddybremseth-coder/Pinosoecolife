import {test} from "node:test";
import assert from "node:assert/strict";
import {plotTown, matchesPlotArea, isPublicPlot, plotAnchor} from "./plot-listings";
import {footprintLimit, sketchShares, urbanLimits} from "./plot-sketch";

test("separate footprint limits always conserve the plot",()=>{
  assert.equal(footprintLimit("rustico",35),2);
  assert.deepEqual(sketchShares([50,20,5],2),[2,20,5,73]);
  assert.deepEqual(sketchShares([1.2,90.1,10],2),[1.2,90.1,8.7,0]);
  for(const rate of urbanLimits){
    const shares=sketchShares([50,20,5],footprintLimit("urbano",rate));
    assert.equal(shares[0],rate);
    assert.equal(shares.reduce((a,b)=>a+b),100);
  }
});
test("use named locations or labelled references, never incidental mentions",()=>{
  assert.equal(plotTown({municipality:"El Pinós"}),"pinoso");
  assert.equal(plotTown({notes:"Fint sted nær Pinoso, Aspe og Biar"}),"");
  assert.equal(plotTown({location:"Busot 8 / 127 - Rústico"}),"busot");
  assert.equal(plotTown({plot_number:"Urbano Aspe - Carche"}),"aspe");
  assert.equal(plotTown({plot_number:"Monforte - Parcela 14/8"}),"monforte del cid");
  assert.equal(plotTown({location:"Aspe",notes:"Cadastral Number: 03105A006002240000WU"}),"");
  assert.equal(plotTown({municipality:"Aspe",catastro_ref:"03105A006002240000WU"}),"");
  assert.equal(plotTown({notes:"Cadastral Number: 03105A006002240000WU"}),"pinoso");
  assert.equal(matchesPlotArea(plotTown({municipality:"Hondón de las Nieves"}),"hondon-dalene"),true);
  assert.equal(matchesPlotArea("hondon de los frailes","hondon-de-las-nieves"),false);
  assert.equal(matchesPlotArea("salinas","monovar"),false);
});
test("public listings require positive publication and exclude inactive listings",()=>{
  const plot={source:"kml",location:"Pinoso",id:"one",website_published:true};
  assert.ok(isPublicPlot(plot));
  assert.equal(plotAnchor(plot),"plot-one");
  for (const website_published of [false,null,undefined]) assert.ok(!isPublicPlot({...plot,website_published}));
  for (const notes of ["Vendido","On hold","Reservert"]) assert.ok(!isPublicPlot({...plot,notes}));
});
