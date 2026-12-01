import assert from "node:assert/strict";
import {test} from "node:test";
import {parsePlanningPoint,planningQuery,validPlanningPoint,WFS_ENDPOINT,WFS_TYPE} from "./wfs-point";
const point={lat:38.4,lng:-1.04};
const ring=[[-1.05,38.39],[-1.03,38.39],[-1.03,38.41],[-1.05,38.41],[-1.05,38.39]];
const hole=[[-1.045,38.395],[-1.035,38.395],[-1.035,38.405],[-1.045,38.405],[-1.045,38.395]];
const props={MUNICIPIO:"El Pinós",CPM:"03105",EXPEDIENTE:"fixture-123",CLAS_SUELO:"SNU-C",ZON_SUELO:"ZRC-AG",DENOMINACION:"Fixture only",DESCRIPCION:"Fixture only"};
const feature={type:"Feature",geometry:{type:"Polygon",coordinates:[ring]},properties:props};
const collection=(features:unknown[])=>({type:"FeatureCollection",numberMatched:features.length,features});
test("fixed upstream and bounded CRS84 query",()=>{
 const u=new URL(planningQuery(point));assert.equal(u.origin+u.pathname,WFS_ENDPOINT);
 assert.equal(u.searchParams.get("typeNames"),WFS_TYPE);
 assert.equal(u.searchParams.get("count"),"12");
 assert.match(u.searchParams.get("bbox")||"",/^-1\.0400200,38\.3999800,-1\.0399800,38\.4000200,/);
 assert.equal(validPlanningPoint({lat:90,lng:0}),false);
 assert.throws(()=>planningQuery({lat:NaN,lng:0}));
});
test("single containing polygon returns point evidence only",()=>{
 const r=parsePlanningPoint(collection([feature]),point);
 assert.equal(r.status,"point_observation");assert.equal(r.observation?.zone,"ZRC-AG");
 assert.equal(r.coverage,"point_only");assert.equal(r.buildabilityEstablished,false);
});
test("polygon holes and bounding-box false positives do not count as hits",()=>{
 const f={...feature,geometry:{type:"Polygon",coordinates:[ring,hole]}};
 assert.equal(parsePlanningPoint(collection([f]),point).status,"no_match");
 assert.equal(parsePlanningPoint(collection([feature]),{lat:38.42,lng:-1.04}).status,"no_match");
});
test("multiple hits, boundary and truncated collections are unresolved",()=>{
 assert.equal(parsePlanningPoint(collection([feature,feature]),point).status,"ambiguous");
 assert.equal(parsePlanningPoint(collection([feature]),{lat:38.39,lng:-1.04}).status,"ambiguous");
 assert.equal(parsePlanningPoint({...collection([feature]),numberMatched:20},point).status,"ambiguous");
});
test("unsupported CRS, geometry and attributes fail closed",()=>{
 assert.equal(parsePlanningPoint({...collection([feature]),crs:{properties:{name:"EPSG:25830"}}},point).status,"invalid_response");
 assert.equal(parsePlanningPoint(collection([{...feature,geometry:{type:"Point",coordinates:[-1.04,38.4]}}]),point).status,"invalid_response");
 assert.equal(parsePlanningPoint(collection([{...feature,properties:{...props,ZON_SUELO:"UNKNOWN"}}]),point).status,"invalid_response");
});
test("multipolygon supported; municipality code outside Valencia rejected",()=>{
 const f={...feature,geometry:{type:"MultiPolygon",coordinates:[[ring]]}};
 assert.equal(parsePlanningPoint(collection([f]),point).status,"point_observation");
 assert.equal(parsePlanningPoint(collection([{...f,properties:{...props,CPM:"30022"}}]),point).status,"invalid_response");
});
