import { BUILDING_RULES } from "./planning-rule-catalogue";
import type { BuildingRule } from "./planning-rule-types";

export const PLANNING_VIEWER = "https://visor.gva.es/visor/?capas=spaicv0702_plan_zonificacion";
export const PLANNING_DATASET = "https://dadesobertes.gva.es/es/dataset/planeamiento-urbanistico-de-la-comunitat-valenciana-zonificacion-urbanistica";
export const RULE_SNAPSHOT = "2026-12-01";

const normal = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/\s+/g," ");
const aliases: Record<string,string> = {
  "el pinos":"pinoso", "el pinos / pinoso":"pinoso","pinoso / el pinos":"pinoso",
  "monover":"monovar","monover / monovar":"monovar","monovar / monover":"monovar",
  "el fondo de les neus":"hondon de las nieves","hondon de las nieves / el fondo de les neus":"hondon de las nieves",
  "el fondo dels frares":"hondon de los frailes",
  "jalo":"xalo","jalon":"xalo","xalo / jalon":"xalo",
};
export const canonicalMunicipality=(value: string)=>{const key=normal(value);return Object.prototype.hasOwnProperty.call(aliases,key)?aliases[key]:key;};
const sameMunicipality=(name:string,rule:BuildingRule)=>rule.municipality.split("/").some(part=>canonicalMunicipality(part)===name);
export type PlotPlanningContext = {
 municipality:string;
 references:readonly BuildingRule[];
 proposals:readonly BuildingRule[];
 // Never inferred from announcement text, surface area or cadastral reference.
 plotZone: null;
 buildabilityEstablished: false;
};
export function getPlotPlanningContext(municipality?:string):PlotPlanningContext {
 const name=typeof municipality==="string"?canonicalMunicipality(municipality):"";
 const matches=name?BUILDING_RULES.filter(r=>r.status!=="illustrative"&&sameMunicipality(name,r)):[];
 return {municipality:typeof municipality==="string"?municipality.trim():"",references:matches.filter(r=>r.status==="source_candidate"),proposals:matches.filter(r=>r.status==="proposal"),plotZone:null,buildabilityEstablished:false};
}
export function hasPlanningSource(municipality?:string) {
 const result=getPlotPlanningContext(municipality);
 return result.references.length>0||result.proposals.length>0;
}
