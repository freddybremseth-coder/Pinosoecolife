// Source snapshot: RealtyFlow PropertyCheck, 2026-12-01; not approved current or parcel-specific rules.
/** Scenario calculations, never a licence or a parcel-specific planning opinion. */
export const FEATURES = ["basement","pergola","coveredTerrace","openTerrace","pool","garage"] as const;
export type Feature = typeof FEATURES[number];
export type FeatureRule = { footprint: number | null; floorArea: number | null; allowed: boolean | null; complementary?: boolean | null };
export type BuildingRule = {
  id:string; municipality:string; land:"rustic"|"urban"; zone:string; source:string; article:string; version:string;
  status:"source_candidate"|"proposal"|"illustrative";
  minimum:number|null; occupancy:number|null; floorRatio:number|null; floors:number|null; height:number|null;
  parcelScope?:"new_division"|"existing_lot";
  minFrontageM?:number;
  residentialUse?:"prohibited"|"conditional"|"unresolved";
  basementMaxGroundFloor?:boolean;
  complementaryCap?: {plotRatio:number; relativeToBuildingFootprint:boolean};
  featureNotes?:Partial<Record<Feature,string>>;
  setbacks:string; features:Partial<Record<Feature,FeatureRule>>;
};
