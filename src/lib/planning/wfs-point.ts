// ICV informational point observation, not a parcel intersection or a licence.
export const WFS_ENDPOINT = "https://terramapas.icv.gva.es/0702_Planeamiento";
export const WFS_TYPE = "Planeamiento.Zonificacion";
const CRS84 = "urn:ogc:def:crs:OGC::CRS84";
const LIMIT = 12;
const classes = ["SU","SUZ","SNU-C","SNU-P"];
const zones = ["ZUR-RE","ZUR-IN","ZUR-TR","ZUR-NHT","ZND-RE","ZND-IN","ZND-TR","ZRC-AG","ZRC-EX","ZRC-FO","ZRP-AG","ZRP-NA-LG","ZRP-NA-MU","ZRP-CA","ZRP-CT","ZRP-CR","ZRP-CF","ZRP-PC","ZRP-DP","ZRP-OT","ZRP-RI"];
export type Point = {lat:number;lng:number};
export type PlanningObservation = {
 municipality:string; ineCode:string; expediente:string; plan:string; landClass:string; zone:string; description:string;
};
export type PointResult = {
 status:"point_observation"|"no_match"|"ambiguous"|"invalid_response";
 observation:PlanningObservation|null; coverage:"point_only"; buildabilityEstablished:false;
};
const outcome=(status:PointResult["status"],observation:PlanningObservation|null=null):PointResult=>({status,observation,coverage:"point_only",buildabilityEstablished:false});
export function validPlanningPoint(p:Point){
 // Conservative bounding rectangle; does not establish that the point is in Valencia.
 return Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&p.lat>=37.75&&p.lat<=40.9&&p.lng>=-1.6&&p.lng<=0.9;
}
export function planningQuery(p:Point){
 if(!validPlanningPoint(p))throw Error("invalid_point");
 const u=new URL(WFS_ENDPOINT);
 const d=.00002;
 u.search=new URLSearchParams({service:"WFS",request:"GetFeature",version:"2.0.0",typeNames:WFS_TYPE,outputFormat:"application/json",srsName:CRS84,count:String(LIMIT),bbox:[(p.lng-d).toFixed(7),(p.lat-d).toFixed(7),(p.lng+d).toFixed(7),(p.lat+d).toFixed(7),CRS84].join(",")}).toString();
 return u.toString();
}
const record=(v:unknown):Record<string,unknown>|null=>typeof v==="object"&&v!==null&&!Array.isArray(v)?v as Record<string,unknown>:null;
type Position = [number,number,...number[]];
function pos(v:unknown):v is Position {
 return Array.isArray(v)&&v.length>=2&&v.length<=3&&v.every(n=>typeof n==="number"&&Number.isFinite(n))&&Math.abs(v[0])<=180&&Math.abs(v[1])<=90;
}
type Location = "in"|"out"|"boundary"|"invalid";
function ringLocation(r:unknown,p:Point):Location {
 if(!Array.isArray(r)||r.length<4||r.length>100000||!r.every(pos))return "invalid";
 const ring=r as Position[];
 if(ring[0][0]!==ring[ring.length-1][0]||ring[0][1]!==ring[ring.length-1][1])return "invalid";
 let inside=false,boundary=false;
 for(let i=1;i<ring.length;i++){
  const [x1,y1]=ring[i-1],[x2,y2]=ring[i];
  const dx=x2-x1,dy=y2-y1,length2=dx*dx+dy*dy;
  if(length2>0){
   const t=Math.max(0,Math.min(1,((p.lng-x1)*dx+(p.lat-y1)*dy)/length2));
   // Near a boundary is ambiguous rather than selecting a zone by rounding.
   if(Math.hypot(p.lng-(x1+t*dx),p.lat-(y1+t*dy))<=1e-8)boundary=true;
  }
  if((y1>p.lat)!==(y2>p.lat)&&p.lng<(x2-x1)*(p.lat-y1)/(y2-y1)+x1)inside=!inside;
 }
 return boundary?"boundary":inside?"in":"out";
}
function polygonLocation(rings:unknown,p:Point):Location {
 if(!Array.isArray(rings)||!rings.length||rings.length>256)return "invalid";
 const states=rings.map(r=>ringLocation(r,p));
 if(states.includes("invalid"))return "invalid";
 if(states[0]==="out")return "out";
 if(states.includes("boundary"))return "boundary";
 return states.slice(1).includes("in")?"out":"in";
}
function geometryLocation(geometry:unknown,p:Point):Location {
 const g=record(geometry);
 if(!g)return "invalid";
 if(g.type==="Polygon")return polygonLocation(g.coordinates,p);
 if(g.type==="MultiPolygon"&&Array.isArray(g.coordinates)&&g.coordinates.length>0&&g.coordinates.length<=256){
  const states=g.coordinates.map(r=>polygonLocation(r,p));
  if(states.includes("invalid"))return "invalid";
  if(states.includes("boundary"))return "boundary";
  return states.includes("in")?"in":"out";
 }
 return "invalid";
}
function attributes(properties:unknown):PlanningObservation|null {
 const props=record(properties);if(!props)return null;
 const fields=new Map<string,unknown>();
 for(const [k,v] of Object.entries(props)){
  const key=k.toUpperCase();if(fields.has(key))return null;fields.set(key,v);
 }
 const read=(k:string,limit:number)=>{const v=fields.get(k);return typeof v==="string"&&v.trim().length<=limit?v.trim():"";};
 const municipality=read("MUNICIPIO",160),ineCode=read("CPM",5),expediente=read("EXPEDIENTE",120),landClass=read("CLAS_SUELO",12),zone=read("ZON_SUELO",20);
 if(!municipality||!/^((03|12|46)\d{3})$/.test(ineCode)||!expediente||!classes.includes(landClass)||!zones.includes(zone))return null;
 return {municipality,ineCode,expediente,landClass,zone,plan:read("DENOMINACION",240),description:read("DESCRIPCION",240)};
}
export function parsePlanningPoint(payload:unknown,p:Point):PointResult {
 const root=record(payload);
 if(!validPlanningPoint(p)||!root||root.type!=="FeatureCollection"||!Array.isArray(root.features))return outcome("invalid_response");
 // GeoJSON defaults to lon/lat; reject an explicitly incompatible CRS.
 if(root.crs!==undefined&&root.crs!==null){
  const name=record(record(root.crs)?.properties)?.name;
  if(name!==CRS84&&name!=="urn:ogc:def:crs:OGC:1.3:CRS84"&&name!=="OGC:CRS84")return outcome("invalid_response");
 }
 const matched=root.numberMatched??root.totalFeatures;
 if(typeof matched==="number"&&(!Number.isInteger(matched)||matched!==root.features.length))return outcome("ambiguous");
 if(root.features.length>=LIMIT)return outcome("ambiguous");
 const hits:PlanningObservation[]=[];
 for(const raw of root.features){
  const f=record(raw);if(!f||f.type!=="Feature")return outcome("invalid_response");
  const location=geometryLocation(f.geometry,p);
  if(location==="invalid")return outcome("invalid_response");
  if(location==="boundary")return outcome("ambiguous");
  if(location==="in"){
   const item=attributes(f.properties);if(!item)return outcome("invalid_response");hits.push(item);
  }
 }
 if(hits.length!==1)return outcome(hits.length?"ambiguous":"no_match");
 return outcome("point_observation",hits[0]);
}
