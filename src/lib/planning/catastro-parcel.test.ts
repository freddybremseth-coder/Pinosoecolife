import assert from "node:assert/strict";
import {test} from "node:test";
import {resolveParcelReference,parcelGeometryQuery,CATASTRO_PARCEL_WFS} from "./catastro-parcel";
test("consistent parcel and property references identify the same parcel prefix",()=>{
 const r=resolveParcelReference(["4162401TF3146S","4162401tf3146s0001AB"]);
 assert.deepEqual(r,{status:"single",reference:"4162401TF3146S"});
});
test("conflicting, missing and malformed references do not select a parcel",()=>{
 assert.equal(resolveParcelReference(["4162401TF3146S","3662001TF3136S"]).status,"conflict");
 assert.equal(resolveParcelReference([null,undefined," "]).status,"missing");
 assert.equal(resolveParcelReference(["Plot 4162401TF3146S"]).status,"invalid");
 assert.equal(resolveParcelReference([123]).status,"invalid");
});
test("GetParcel query has fixed endpoint and explicit parcel reference and CRS",()=>{
 const u=new URL(parcelGeometryQuery("4162401TF3146S"));
 assert.equal(u.origin+u.pathname,CATASTRO_PARCEL_WFS);
 assert.equal(u.searchParams.get("STOREDQUERY_ID"),"GetParcel");
 assert.equal(u.searchParams.get("refcat"),"4162401TF3146S");
 assert.equal(u.searchParams.get("srsname"),"EPSG::25830");
 assert.throws(()=>parcelGeometryQuery("4162401TF3146S0001AB"));
});
