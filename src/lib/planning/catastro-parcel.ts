/** Catastro INSPIRE GetParcel returns the registered parcel geometry, not planning rights.
 * Documentation: https://www.catastro.hacienda.gob.es/webinspire/documentos/inspire-cp-WFS_en.pdf, p.6.
 */
export const CATASTRO_PARCEL_WFS="https://ovc.catastro.meh.es/INSPIRE/wfsCP.aspx";
export const CATASTRO_PARCEL_CRS="EPSG::25830";
export type ParcelReference={status:"missing"|"invalid"|"conflict"|"single";reference:string|null};
export function resolveParcelReference(values:readonly unknown[]):ParcelReference{
 const refs=new Set<string>();
 for(const v of values){
  if(v===null||v===undefined||v==="")continue;
  if(typeof v!=="string")return {status:"invalid",reference:null};
  const s=v.trim().toUpperCase().replace(/\s+/g,"");
  if(!s)continue;
  // Accept 14-character parcel or full 20-character property reference, not a free-text extraction.
  // Syntax only: the upstream identifier and geometry must be independently matched.
  if(!/^[A-Z0-9]{14}(?:[A-Z0-9]{6})?$/.test(s)||!/\d/.test(s.slice(0,14)))return {status:"invalid",reference:null};
  refs.add(s.slice(0,14));
 }
 if(refs.size!==1)return {status:refs.size?"conflict":"missing",reference:null};
 return {status:"single",reference:[...refs][0]};
}
export function parcelGeometryQuery(reference:string){
 const resolved=resolveParcelReference([reference]);
 if(resolved.status!=="single"||resolved.reference!==reference)throw Error("invalid_parcel_reference");
 const url=new URL(CATASTRO_PARCEL_WFS);
 url.search=new URLSearchParams({service:"WFS",version:"2.0.0",request:"GetFeature",STOREDQUERY_ID:"GetParcel",refcat:reference,srsname:CATASTRO_PARCEL_CRS}).toString();
 return url.toString();
}
