export const SIGPAC_VIEWER="https://sigpac.mapa.gob.es/fega/visor/";
export const PATFOR_DATASET="https://dadesobertes.gva.es/dataset/patfor-terreno-forestal";
export function ruralSigpacSearchFields(reference:string|null){
 if(!reference||!/^\d{5}[A-Z]\d{8}$/.test(reference))return null;
 const province=Number(reference.slice(0,2)),municipality=Number(reference.slice(2,5)),polygon=Number(reference.slice(6,9)),parcel=Number(reference.slice(9,14));
 if(province<1||province>52||municipality<1||polygon<1||parcel<1)return null;
 // Catastro prefix alone cannot establish SIGPAC aggregate, zone, recinto, or use.
 return {province,municipality,polygon,parcel,aggregate:null,zone:null,recinto:null};
}
