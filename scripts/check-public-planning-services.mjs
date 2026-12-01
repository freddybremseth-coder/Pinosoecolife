// Diagnostic only. Uses public service documentation examples and a generic city-centre point.
 // No credentials, RealtyFlow inventory, user parcel references, raw geometry, or response bodies in logs.
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const { planningQuery,parsePlanningPoint,WFS_ENDPOINT,WFS_TYPE }=require('../.planning-tests/wfs-point.js');
const { parcelGeometryQuery }=require('../.planning-tests/catastro-parcel.js');
const publicPoint={lat:39.4699,lng:-0.3763};
const publicExample='3662001TF3136S'; // Published Catastro WFS manual, p.8.
const MAX=2_000_000;
async function bounded(url,accept){
 const res=await fetch(url,{headers:{Accept:accept},redirect:'error',signal:AbortSignal.timeout(15000)});
 if(!res.body)throw Error('empty_body');
 const reader=res.body.getReader(),decoder=new TextDecoder();let size=0,body='';
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX){await reader.cancel();throw Error('response_limit');}body+=decoder.decode(value,{stream:true});}
  body+=decoder.decode();
 }finally{reader.releaseLock();}
 return {ok:res.ok,http:res.status,contentType:(res.headers.get('content-type')||'').split(';')[0],size,body};
}
const safeError=e=>e?.name==='TimeoutError'||e?.name==='AbortError'?'timeout':e?.message==='response_limit'?'response_limit':'transport_or_parse_failure';
const meta=r=>({http:r.http,contentType:r.contentType,size:r.size});
async function probeCapabilities(){
 try{
  const u=new URL(WFS_ENDPOINT);u.search=new URLSearchParams({service:'WFS',version:'2.0.0',request:'GetCapabilities'}).toString();
  const r=await bounded(u,'application/xml,text/xml');
  const capabilities=r.ok&&/<(?:[\w.-]+:)?WFS_Capabilities\b/.test(r.body)&&!/<(?:[\w.-]+:)?ExceptionReport\b/.test(r.body);
  return {...meta(r),capabilities,layerMentioned:r.body.includes(WFS_TYPE),jsonMentioned:/application\/(?:geo\+)?json|GeoJSON/i.test(r.body),crs84Mentioned:/CRS84/i.test(r.body),advertisedCrs:[...new Set((r.body.match(/(?:urn:ogc:def:crs:EPSG(?::[0-9.]*)?:\d+|EPSG(?::|::)\d+|https?:\/\/www\.opengis\.net\/def\/crs\/EPSG\/\d+\/\d+)/gi)||[]))].slice(0,30),advertisedJson:[...new Set(r.body.match(/application\/(?:geo\+)?json|GeoJSON/gi)||[])].slice(0,10)};
 }catch(e){return {capabilities:false,error:safeError(e)};}
}
function exceptionInfo(body){
 const tag=body.match(/<(?:[\w.-]+:)?Exception\b[^>]{0,400}>/)?.[0]||'';
 const code=tag.match(/exceptionCode=["']([A-Za-z0-9_.-]{1,80})["']/)?.[1]||null;
 const locator=tag.match(/locator=["']([A-Za-z0-9_.:-]{1,80})["']/)?.[1]||null;
 const msg=body.match(/<(?:[\w.-]+:)?ExceptionText(?:\s[^>]*)?>([^<]{0,500})</)?.[1]||'';
 // Report known protocol categories only, not uncontrolled remote text.
 const hints=['CRS','SRS','BBOX','outputFormat','InvalidParameterValue','OperationNotSupported','typeName','GeoJSON'].filter(k=>msg.toLowerCase().includes(k.toLowerCase()));
 return {code,locator,hints};
}
async function probePlanning(url=planningQuery(publicPoint)){
 try{
  const r=await bounded(url,'application/json,application/geo+json');
  if(!r.ok||!/(?:geo\+)?json/i.test(r.contentType))return {...meta(r),verified:false,status:'not_json',exception:exceptionInfo(r.body)};
  const p=JSON.parse(r.body),parsed=parsePlanningPoint(p,publicPoint);
  const fields=p?.features?.[0]?.properties;
  const keys=['MUNICIPIO','CPM','EXPEDIENTE','DENOMINACION','CLAS_SUELO','ZON_SUELO','DESCRIPCION'];
  const fieldTypes=Object.fromEntries(keys.map(k=>[k,typeof (fields?.[k]??fields?.[k.toLowerCase()])]));
  return {...meta(r),verified:parsed.status==='point_observation',status:parsed.status,featureCount:Array.isArray(p?.features)?p.features.length:null,fieldTypes,crsDeclared:p?.crs!==undefined};
 }catch(e){return {verified:false,error:safeError(e)};}
}
async function probeCatastro(){
 try{
  const r=await bounded(parcelGeometryQuery(publicExample),'application/gml+xml,application/xml,text/xml');
  // Structural diagnostic only, not a GML parser or full geometry validation.
  const exception=/<(?:[\w.-]+:)?ExceptionReport\b/.test(r.body);
  const parcels=(r.body.match(/<(?:[\w.-]+:)?CadastralParcel(?:\s|>)/g)||[]).length;
  const idMatches=[...r.body.matchAll(/<(?:[\w.-]+:)?nationalCadastralReference(?:\s[^>]*)?>\s*([A-Z0-9]{14})\s*<\/(?:[\w.-]+:)?nationalCadastralReference>/g)].map(x=>x[1]);
  const geometryMentioned=/<(?:[\w.-]+:)?(?:Polygon|MultiSurface|Surface|posList)(?:\s|>)/.test(r.body);
  const crsMentioned=/25830/.test(r.body);
  return {...meta(r),verified:r.ok&&!exception&&parcels===1&&idMatches.length===1&&idMatches[0]===publicExample&&geometryMentioned&&crsMentioned,exception,parcelCount:parcels,referenceMatches:idMatches.length===1&&idMatches[0]===publicExample,geometryMentioned,crsMentioned};
 }catch(e){return {verified:false,error:safeError(e)};}
}
// Diagnostic candidates only. WFS EPSG:4326 axis order is latitude/longitude.
const epsg4326="urn:ogc:def:crs:EPSG::4326";
const p=publicPoint,d=.00002;
function candidate4326(outputFormat){
 const u=new URL(planningQuery(publicPoint));
 u.searchParams.set("srsName",epsg4326);
 u.searchParams.set("bbox",[p.lat-d,p.lng-d,p.lat+d,p.lng+d,epsg4326].join(","));
 u.searchParams.set("outputFormat",outputFormat);
 return u.toString();
}
const [capabilities,planning,catastro,epsgJson,epsgGeoJson,epsgNamed,epsgNamedCapital]=await Promise.all([probeCapabilities(),probePlanning(),probeCatastro(),probePlanning(candidate4326("application/json")),probePlanning(candidate4326("application/geo+json")),probePlanning(candidate4326("geojson")),probePlanning(candidate4326("GeoJSON"))]);
const result={capabilities,planning,catastro,diagnosticCandidates:{epsg4326Json:epsgJson,epsg4326GeoJson:epsgGeoJson,epsg4326NamedGeoJson:epsgNamed,epsg4326NamedCapitalGeoJson:epsgNamedCapital},checkedAt:new Date().toISOString(),activationAllowed:false};
console.log(JSON.stringify(result,null,2));
if(!planning.verified||!catastro.verified||!capabilities.capabilities)process.exitCode=1;
