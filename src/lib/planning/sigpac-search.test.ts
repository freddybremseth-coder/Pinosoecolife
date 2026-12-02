import assert from "node:assert/strict";
import {test} from "node:test";
import {ruralSigpacSearchFields} from "./sigpac-search";
test("rural reference provides search hints only",()=>{
 assert.deepEqual(ruralSigpacSearchFields("03019A00700042"),{province:3,municipality:19,polygon:7,parcel:42,aggregate:null,zone:null,recinto:null});
});
test("urban, malformed, missing and full property identifiers are not parsed as rural search hints",()=>{
 for(const ref of [null,"2986402YH0428N","03019A007000420000AA","invalid","00000A00000000"])assert.equal(ruralSigpacSearchFields(ref),null);
});
