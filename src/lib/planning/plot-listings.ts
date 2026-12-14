import { identifyPlot } from "./plot-identity";
import { canonicalMunicipality } from "./plot-planning";
import { ruralSigpacSearchFields } from "./sigpac-search";

export type LandPlot = {
  id?: string;
  plot_number?: string;
  plotNumber?: string;
  area?: number;
  price?: number;
  location?: string;
  municipality?: string;
  zoning?: string;
  water?: boolean;
  electricity?: boolean;
  slope?: string;
  road_access?: boolean;
  roadAccess?: boolean;
  notes?: string;
  lat?: number;
  lng?: number;
  source?: string;
  website_published?: boolean | null;
  cadastral_reference?: string;
  cadastralReference?: string;
  referencia_catastral?: string;
  referenciaCatastral?: string;
  catastro_ref?: string;
  catastroRef?: string;
  polygon?: string | number;
  poligono?: string | number;
  polígono?: string | number;
  parcel?: string | number;
  parcela?: string | number;
  registry_number?: string;
  finca_registral?: string;
};

export function formatEuro(value?: number) {
  if (!value) return "Pris på forespørsel";
  return new Intl.NumberFormat("nb-NO", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
}

export function normalize(value?: string | number) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function normalizeNumber(value?: string | number) {
  return String(value || "").replace(/[^0-9]/g, "").replace(/^0+/, "");
}

export function plotRef(plot: LandPlot) {
  return plot.plot_number || plot.plotNumber || plot.id || "Tomt";
}

export function getCatastroRef(plot: LandPlot) {
  return identifyPlot(plot).displayReference || "";
}
export function getPolygon(plot: LandPlot) {
  return ruralSigpacSearchFields(identifyPlot(plot).parcelReference)?.polygon || "";
}
export function getParcel(plot: LandPlot) {
  return ruralSigpacSearchFields(identifyPlot(plot).parcelReference)?.parcel || "";
}

function parseSourceArea(notes?: string) {
  if (!notes) return 0;
  const matches = Array.from(notes.matchAll(/(\d{1,3}(?:[.\s-]\d{3})+|\d{4,6})\s*m(?:²|2)/gi));
  const values = matches
    .map((match) => Number(String(match[1] || "").replace(/[.\s-]/g, "")))
    .filter((value) => Number.isFinite(value) && value > 0);
  return values.length ? Math.max(...values) : 0;
}

export function getPlotArea(plot: LandPlot) {
  const importedArea = Number(plot.area || 0);
  const sourceArea = parseSourceArea(plot.notes);

  if (!sourceArea) return importedArea;
  if (!importedArea) return sourceArea;
  if (importedArea < 1000 && sourceArea >= 1000) return sourceArea;
  if (sourceArea >= importedArea * 5) return sourceArea;
  return importedArea;
}

export function getSourceTextZoning(plot: LandPlot) {
  const sourceText = normalize([plotRef(plot), plot.location, plot.notes].filter(Boolean).join(" "));
  if (/\burbanizable\b/.test(sourceText)) return "urbanizable";
  if (/\burbano\b|\burbana\b/.test(sourceText)) return "urbano";
  if (/\brustico\b|\brustica\b/.test(sourceText)) return "rustico";
  return "";
}

export function getPlotZoning(plot: LandPlot) {
  return getSourceTextZoning(plot) || normalize(plot.zoning) || "";
}

export function formatZoning(plot: LandPlot) {
  const zoning = getPlotZoning(plot);
  if (zoning === "rustico") return "Rústico";
  if (zoning === "urbano") return "Urbano";
  if (zoning === "urbanizable") return "Urbanizable";
  return plot.zoning || "Ikke oppgitt";
}

export function matchesPolygonParcel(plot: LandPlot, polygon?: string, parcel?: string) {
  const selectedPolygon = normalizeNumber(polygon);
  const selectedParcel = normalizeNumber(parcel);
  if (!selectedPolygon && !selectedParcel) return true;

  const plotPolygon = normalizeNumber(getPolygon(plot));
  const plotParcel = normalizeNumber(getParcel(plot));
  return (!selectedPolygon || plotPolygon === selectedPolygon) && (!selectedParcel || plotParcel === selectedParcel);
}

const ecoLifePlotTerms = [
  "pinoso",
  "pinosos",
  "el pinos",
  "monovar",
  "la romana",
  "hondon",
  "aspe",
  "novelda",
  "monforte",
  "monforte del cid",
  "biar",
  "villena",
  "sax",
  "jumilla",
  "altiplano",
  "barbarroja",
  "barba-roja",
  "font del llop",
  "alenda golf",
  "ubeda",
  "culebron",
  "lel",
  "encebras",
  "raspay",
  "casas pastor",
  "rodriguillo",
  "el prado",
  "herrada",
  "paredon",
  "canada del trigo",
];

const ecoLifeCadastralPrefixes = [
  "03105",
  "03089",
  "03114",
  "03077",
  "03078",
  "03019",
  "03093",
  "03088",
  "03043",
  "03140",
  "03123",
  "30022",
];

const outsideEcoLifeTerms = [
  "benissa",
  "calpe",
  "altea",
  "el campello",
  "campello",
  "busot",
  "crevillent",
  "elche",
  "matola",
  "balsares",
  "torrellano",
  "las bayas",
  "baya alta",
  "asprillas",
  "daimes",
];

const inactivePlotTerms = ["sold", "solgt", "vendido", "vendida", "vendidos", "vendidas", "reservado", "reservada", "reserved", "reservert", "on hold", "on_hold", "kjopt", "kjøpt"];

export function plotText(plot: LandPlot) {
  return normalize(
    [
      plotRef(plot),
      plot.location,
      plot.municipality,
      identifyPlot(plot).municipality,
      plot.zoning,
      plot.notes,
      getCatastroRef(plot),
      getPolygon(plot),
      getParcel(plot),
      plot.registry_number,
      plot.finca_registral,
    ]
      .filter(Boolean)
      .join(" "),
  );
}

function isInactivePlot(plot: LandPlot) {
  const haystack = plotText(plot);
  return inactivePlotTerms.some((term) => haystack.includes(term));
}

function isEcoLifeAreaPlot(plot: LandPlot) {
  // Google My Maps/KML plots were all confirmed by the owner as suitable for Pinoso Eco Life,
  // including Elche and Mutxamel. Do not apply the older municipality blacklist to this source.
  const source = normalize(plot.source);
  if (source === "kml" || source === "google_my_maps_kmz") return true;

  const haystack = plotText(plot);
  if (outsideEcoLifeTerms.some((term) => haystack.includes(normalize(term)))) return false;

  const termMatch = ecoLifePlotTerms.some((term) => haystack.includes(normalize(term)));
  const catastroRef = getCatastroRef(plot);
  const cadastralMatch = ecoLifeCadastralPrefixes.some((prefix) => catastroRef.startsWith(prefix));
  return termMatch || cadastralMatch;
}


// Use the same public inventory and exclusions for overview, area guides and map.
export function isPublicPlot(plot: LandPlot) {
  return plot.website_published === true && isEcoLifeAreaPlot(plot) && !isInactivePlot(plot);
}

const localNames = [
  "pinoso","el pinos","monovar","monover","la romana","hondon de las nieves","hondon de los frailes",
  "aspe","novelda","monforte del cid","biar","villena","sax","jumilla","castalla","banyeres de mariola","busot",
];
function locationName(value?: string) {
  const name = canonicalMunicipality(value || "").replace(/^(?:urbano|urbana|rustico|rustica|parcela) +/, "");
  const found = localNames.find(city => name === city ||
    (name.startsWith(city) && /^\s+(?:[-–/]|\d|lg\s|parcela\b|suelo\b|urb\b)/.test(name.slice(city.length))));
  if (found) return canonicalMunicipality(found);
  if (/^monforte\s*-\s*parcela\b/.test(name)) return "monforte del cid";
  return "";
}

export function plotTown(plot: LandPlot) {
  const identity = identifyPlot(plot);
  if (identity.municipalityBasis === "conflict") return "";
  const official = canonicalMunicipality(identity.municipality || identity.recordedMunicipality);
  const local = locationName(plot.location);
  const title = locationName(plot.plot_number || plot.plotNumber);
  // An ambiguous location is safer in the general list than on the wrong area page.
  const signals = new Set([official,local,title].filter(Boolean));
  if (signals.size !== 1) return "";
  return official || local || title;
}

export function matchesPlotArea(town: string, slug: string) {
  if (!town || !slug) return false;
  const hondon = town === "hondon de las nieves" || town === "hondon de los frailes";
  if (slug === "hondon-dalene" || slug === "hondon-dalen") return hondon;
  if (slug === "aspe-monforte") return ["aspe","monforte del cid","novelda"].includes(town);
  return town.replace(/ /g,"-") === slug;
}

export function plotAnchor(plot: LandPlot) {
  return "plot-" + (plot.id || encodeURIComponent(plotRef(plot)));
}
