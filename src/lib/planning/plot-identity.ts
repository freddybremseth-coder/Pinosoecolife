import { canonicalMunicipality } from "./plot-planning";
import { resolveParcelReference } from "./catastro-parcel";

// DGC reference structure; the rural prefix is a municipality clue, not planning zoning.
// INE Alicante municipality table: https://www.ine.es/sdc/es/tablas/provincial/03/V3.html
const municipalities:Record<string,string>={"03002":"Agost","03019":"Aspe","03031":"Benidorm","03043":"Biar","03065":"Elche","03077":"Hondón de las Nieves","03078":"Hondón de los Frailes","03079":"Ibi","03081":"Xaló","03088":"Monforte del Cid","03089":"Monóvar","03090":"Mutxamel","03093":"Novelda","03105":"Pinoso","03114":"La Romana","03123":"Sax","03140":"Villena"};
const rural=/^\d{5}[A-Z]\d{8}(?:\d{4}[A-Z0-9]{2})?$/;
const urban=/^\d{7}[A-Z]{2}\d{4}[A-Z](?:\d{4}[A-Z0-9]{2})?$/;
export function cleanReference(value:unknown){
 if(typeof value!=="string")return null;
 const ref=value.trim().toUpperCase().replace(/\s+/g,"");
 return rural.test(ref)||urban.test(ref)?ref:null;
}
type PlotIdentityInput={municipality?:string;notes?:string;plot_number?:string;plotNumber?:string;cadastral_reference?:unknown;cadastralReference?:unknown;referencia_catastral?:unknown;referenciaCatastral?:unknown;catastro_ref?:unknown;catastroRef?:unknown};
export function identifyPlot(plot:PlotIdentityInput){
 const fields=[plot.cadastral_reference,plot.cadastralReference,plot.referencia_catastral,plot.referenciaCatastral,plot.catastro_ref,plot.catastroRef];
 const explicit=fields.map(cleanReference).filter((v):v is string=>v!==null);
 const invalidExplicit=fields.some(v=>v!=null&&String(v).trim()!==""&&!cleanReference(v));
 const text=typeof plot.notes==="string"?plot.notes.slice(0,20000):"";
 // Only labelled contiguous references; don't concatenate arbitrary notes or use registry IDs.
 const labelled=Array.from(text.matchAll(/(?:cadastral\s+(?:number|reference)|referencia\s+catastral|ref\.?\s*catastral|catastro\s*(?:ref(?:erencia)?\.?)?)\s*[:=]\s*([A-Z0-9]{20}|[A-Z0-9]{14})(?![A-Z0-9])/gi),m=>cleanReference(m[1])).filter((v):v is string=>v!==null);
 const references=[...new Set([...explicit,...labelled])];
 const parcel=resolveParcelReference(references);
 const prefix=parcel.status==="single"?parcel.reference:null;
 const displayReference=prefix?(references.find(v=>v.length===20)||prefix):null;
 const names=[...new Set(Object.values(municipalities))];
 const recorded=typeof plot.municipality==="string"?plot.municipality.trim():"";
 const exact=names.find(n=>canonicalMunicipality(n)===canonicalMunicipality(recorded))||null;
 const ruralRefs=references.filter(v=>rural.test(v));
 const codes=[...new Set(ruralRefs.map(v=>v.slice(0,5)))];
 const refName=codes.length===1?municipalities[codes[0]]||null:null;
 const conflict=Boolean(invalidExplicit||codes.length>1||(exact&&codes.length>0&&(!refName||canonicalMunicipality(exact)!==canonicalMunicipality(refName))));
 const municipality=conflict?null:exact||refName;
 const combined=[plot.plot_number,plot.plotNumber,text].filter(Boolean).join(" ");
 const partialOrMultiple=/\b(?:dos|tres|varias|multiple|flere|2|3)\s+(?:parcelas?|parseller|plots?)\b|\bporci[oó]n\b|\bsegregaci[oó]n\b|\bdel\s+de\s+la\s+parcela\b/i.test(combined);
 return {recordedMunicipality:recorded,municipality,municipalityBasis:conflict?"conflict" as const:exact?"recorded_name" as const:refName?"reference_prefix" as const:"unresolved" as const,referenceSource:explicit.length?"structured" as const:labelled.length?"labelled_note" as const:"missing" as const,references,displayReference:conflict?null:displayReference,parcelReference:!conflict&&!partialOrMultiple&&parcel.status==="single"?prefix:null,needsParcelReview:conflict||partialOrMultiple||parcel.status!=="single",buildabilityEstablished:false as const};
}
