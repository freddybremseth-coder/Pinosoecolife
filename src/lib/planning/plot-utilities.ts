/** Conservative interpretation of imported Google Maps notes.
 * These are seller/import statements, not utility operator confirmations.
 * A false boolean in the legacy feed is never evidence of absence.
 */
export type UtilityFact={label:string;state:"reported"|"possible"|"unavailable"|"alternative"|"review"};
export type PlotUtilityProfile={water:UtilityFact[];electricity:UtilityFact[];access:UtilityFact[];source:"google_maps"|"structured_only"};
type Input={source?:string;notes?:string;water?:boolean;electricity?:boolean;road_access?:boolean;roadAccess?:boolean};
const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/ø/g,"o").replace(/æ/g,"ae").replace(/\s+/g," ").trim();
const add=(a:UtilityFact[],label:string,state:UtilityFact["state"])=>{if(!a.some(x=>x.label===label))a.push({label,state});};
const negative=/(?:\bno (?:tiene|hay|dispone de|es posible|se puede|existe)\b|\bsin\b|\bimposible\b|\bnot available\b|\bno (?:water|well|electricity)\b|\bikke (?:mulig|tilgjengelig|tilkoblet)\b|\bingen\b)/;
const tentative=/(?:\bposible\b|\bposibilidad\b|\bpuede\b|\bquizas\b|\bprobablemente\b|\bpossible\b|\bpotential\b|\bmulig\b|\bmulighet\b)/;
function mentions(text:string,pattern:RegExp){
 // Bound each occurrence by adjacent service topics/punctuation, not the whole ad.
 const out:string[]=[];
 for(const m of text.matchAll(pattern)){
  const i=m.index??0,end=i+m[0].length;
  const before=text.slice(Math.max(0,i-48),i).split(/[;.!?+]|\b(?:agua|luz|riego|electricidad|water|electricity|strom|vann|pozo|well|bronn)\b/).pop()??"";
  const after=text.slice(end,end+72).split(/[;.!?+]|\b(?:agua|luz|riego|electricidad|water|electricity|strom|vann|pozo|well|bronn|placas|paneles|solcelle)\b/)[0]??"";
  // Only prefix qualifiers syntactically attached to this topic count.
  // "Agua potable: posible Agua de riego: sí" must not transfer "posible".
  const prefix=before.match(/(?:\bno (?:tiene|hay|dispone de|es posible(?: conectar)?|se puede(?: conectar)?)|\bsin|\bposibilidad de|\bposible conexion a|\bno (?:existing|available)|\bno|\bingen|\bmulighet for)\s*$/)?.[0]??"";
  const suffix=after.replace(/\b(?:no tiene|no hay|sin|posibilidad de)\s*$/,"").trim();
  out.push(prefix.trim()+" "+m[0]+" "+suffix);
 }
 return out;
}
function classify(a:UtilityFact[],contexts:string[],reported:string,possible:string,absent:string){
 for(const context of contexts){
  if(negative.test(context)||/\b(?:no|nei)\s*$/.test(context))add(a,absent,"unavailable");
  else if(tentative.test(context))add(a,possible,"possible");
  else add(a,reported,"reported");
 }
}
export function extractPlotUtilities(plot:Input):PlotUtilityProfile{
 const water:UtilityFact[]=[],electricity:UtilityFact[]=[],access:UtilityFact[]=[];
 const source=normalize(plot.source??"");
 const isKml=source==="kml"||source==="google_my_maps_kmz";
 const text=isKml&&typeof plot.notes==="string"?normalize(plot.notes.slice(0,20000)):"";
 if(text){
  // Irrigation and drinking water are different supplies. Potabilization is not a potable mains connection.
  classify(water,mentions(text,/\bagua de riego\b|\birrigation water\b|\bvanningsvann\b/g),"Vanningsvann oppgitt","Vanningsvann kan være mulig","Vanningsvann oppgitt utilgjengelig");
  if(/\briego\s*\+\s*posibilidad de luz\b/.test(text))add(water,"Vanningsvann oppgitt","reported");
  const drinkingText=text.replace(/\b(?:sistema|sistemas|equipo) de potabilizacion(?: de agua potable)?\b/g,"[behandling]");
  classify(water,mentions(drinkingText,/\bagua potable\b|\bdrinking water\b|\bdrikkevann\b/g),"Drikkevann oppgitt","Drikkevann kan være mulig","Drikkevann oppgitt utilgjengelig");
  if(/\bagua de riego\s*\+\s*potable\b/.test(drinkingText)&&!/\b(?:sin|no tiene) agua de riego\b/.test(drinkingText)){
   classify(water,mentions(drinkingText,/\bpotable\b/g).filter(x=>!/\bagua potable\b/.test(x)),"Drikkevann oppgitt","Drikkevann kan være mulig","Drikkevann oppgitt utilgjengelig");
  }
  if(/\b(?:sistema|equipo) de potabilizacion\b/.test(text))add(water,/\b(?:incluimos|incluida|incluido)\b/.test(text)?"Vannrensingssystem oppgitt inkludert":"Vannrensingssystem omtalt","alternative");
  classify(water,mentions(text,/\b(?:pozo (?:propio|existente)|own well|egen bronn)\b/g),"Egen brønn oppgitt","Egen brønn kan være mulig","Egen brønn oppgitt utilgjengelig");
  classify(water,mentions(text,/\b(?:agua (?:en|a pie de) (?:el |la )?(?:lindero|limite)|agua a pie de parcela|water (?:at|on) (?:the )?(?:boundary|plot boundary)|vann (?:ved|pa) tomtegrensen)\b/g),"Vann ved tomtegrensen oppgitt","Vann ved tomtegrensen kan være mulig","Vann ved tomtegrensen oppgitt utilgjengelig");
  if(/\b(?:no (?:hay|tiene|dispone de) agua(?! de riego| potable)|sin agua(?! de riego| potable)|agua\s*:\s*(?:no|imposible)|no es posible (?:conectar|tener) agua|water\s*:\s*(?:not possible|no)|vann\s*:\s*(?:nei|ikke mulig)|ikke mulig med vann)\b/.test(text))add(water,"Vann oppgitt utilgjengelig / ikke mulig","unavailable");
  if(/\b(?:luz\s*(?:\+|y)\s*agua|agua\s*(?:\+|y)\s*luz)\s*:\s*ok\b/.test(text)||/\bluz y agua ok\b/.test(text)){
   add(water,"Vann oppgitt tilgjengelig (type ikke spesifisert)","reported");add(electricity,"Strøm oppgitt tilgjengelig (tilkobling ikke bekreftet)","reported");
  }
  if(/\b(?:agua y luz|luz y agua)\s+(?:potable\s+)?posible\b/.test(text)){
   add(water,"Vann kan være mulig","possible");add(electricity,"Strømtilkobling kan være mulig","possible");
  }
  if(/\bcon luz y agua\b(?! potable posible| posible)/.test(text)){
   add(water,"Vann oppgitt tilgjengelig (type ikke spesifisert)","reported");add(electricity,"Strøm oppgitt tilgjengelig (tilkobling ikke bekreftet)","reported");
  }
  if(/\b(?:no tiene luz(?: electrica)?|sin luz|no hay electricidad|luz\s*:\s*(?:no|imposible)|strom\s*:\s*(?:nei|ikke mulig))\b/.test(text))add(electricity,"Nettstrøm oppgitt ikke tilgjengelig","unavailable");
  if(/\b(?:luz\s*:\s*ok|tiene luz electrica)\b/.test(text.replace(/\bno tiene luz electrica\b/g,"")))add(electricity,"Strøm oppgitt tilgjengelig (tilkobling ikke bekreftet)","reported");
  if(/\bluz conectada\b/.test(text)&&!/\bno (?:tiene )?luz conectada\b/.test(text))add(electricity,"Strømtilkobling oppgitt etablert","reported");
  if(/\bluz\s*:?\s*(?:puede|posible|quizas|probablemente)\b|\bposibilidad de luz\b/.test(text))add(electricity,"Strømtilkobling kan være mulig","possible");
  if(/\b(?:placas solares|paneles solares|solcelleanlegg|solar panels)\b/.test(text)){
   const included=/\b(?:incluimos|incluidas|incluidos)\b[^.!?]{0,80}\b(?:placas solares|paneles solares|solcelleanlegg|solar panels)\b/.test(text);
   add(electricity,included?"Solcelleanlegg oppgitt inkludert":"Solcelleanlegg omtalt","alternative");
   if(/\bbaterias\b/.test(text))add(electricity,included?"Batterier oppgitt inkludert":"Batterier omtalt","alternative");
  }
  if(/\b(?:buen acceso|facil acceso|acceso asfaltado|asfaltado hasta la parcela|good access|god adkomst)\b/.test(text)&&!/\b(?:sin|no tiene) (?:buen |facil )?acceso\b/.test(text))add(access,"Adkomst oppgitt","reported");
  if(/\b(?:sin acceso|no tiene acceso|no hay acceso|ingen adkomst)\b/.test(text))add(access,"Adkomst oppgitt ikke tilgjengelig","unavailable");
  if(/\b(?:acceso posible|posibilidad de acceso|mulig adkomst)\b/.test(text))add(access,"Adkomst kan være mulig","possible");
 }
 if(plot.water===true){if(!water.length)add(water,"Vann oppgitt i tomteregisteret","reported");else if(water.some(x=>x.state==="unavailable"))add(water,"Ulike vannopplysninger i register og import – må avklares","review");}
 if(plot.electricity===true){if(!electricity.length)add(electricity,"Strøm oppgitt i tomteregisteret","reported");else if(electricity.some(x=>x.state==="unavailable"))add(electricity,"Ulike strømopplysninger i register og import – må avklares","review");}
 if(plot.road_access===true||plot.roadAccess===true){if(!access.length)add(access,"Adkomst oppgitt i tomteregisteret","reported");else if(access.some(x=>x.state==="unavailable"))add(access,"Ulike adkomstopplysninger i register og import – må avklares","review");}
 // Keep unknown separate from statements that are explicit, but too ambiguous to classify.
 if(text&&!water.length&&/\b(?:agua|riego|pozo|water|well|vann|bronn)\b/.test(text))add(water,"Vann omtalt – se originalteksten","review");
 if(text&&!electricity.length&&/\b(?:luz|electricidad|electricity|strom)\b/.test(text))add(electricity,"Strøm omtalt – se originalteksten","review");
 return {water,electricity,access,source:isKml?"google_maps":"structured_only"};
}
