"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { footprintLimit, plotSizes, sketchShares, urbanLimits, type PlotKind, type UrbanLimit } from "@/lib/planning/plot-sketch";
import { costs, exampleBudget, projectBudget } from "@/lib/planning/project-budget";
import styles from "./EcoLifePlanner.module.css";

type Energy = "grid" | "hybrid" | "independent";
type Goal = "garden" | "orchard" | "animals" | "natural";

const goalLabels: Record<Goal, string> = {
  garden: "Kjøkkenhage og grønnsaker",
  orchard: "Frukttrær, oliven eller mandler",
  animals: "Høner eller annet mindre dyrehold",
  natural: "Mest mulig naturlig tomt og privatliv",
};

const energyLabels: Record<Energy, string> = {
  grid: "Vanlig strømtilkobling",
  hybrid: "Solceller og batteri som supplement",
  independent: "Høy grad av energiuavhengighet",
};

const guideLabels: Record<string, string> = {
  "planlegg-tomten": "Planlegg tomten før du bygger",
  "eksempel-10000m2": "Eksempel: tomt på 10 000 m²",
  "dyrk-egen-mat": "Dyrk din egen mat",
  "regenerativt-jordbruk": "Regenerativt jordbruk",
  "aret-pa-fincaen": "Året på fincaen",
  "dyr-og-smabruk": "Dyr og småbruk",
  "solenergi": "Solenergi og strøm",
  "vann": "Vann og vannforsyning",
};

const priorities = [
  ["Landsbyliv og naboer", "Ta en tur fra huset til torget på en vanlig ukedag. Hvor går du, og hvor må du kjøre?", "landsby"],
  ["Rom for egen dyrking", "Finn ut hvor det er sol, hvor vannet kommer fra og hvem som kan følge opp hagen når du er borte.", "vinland"],
  ["Stille omgivelser og turer", "Gå en tur fra tomtegrensen og lytt etter trafikk. Undersøk adkomsten på regnværsdager.", "fjell"],
  ["Kort vei til det praktiske", "Prøv hverdagsruten til butikk, helsetjenester og andre steder du bruker ofte.", "praktisk"],
] as const;
const uses = ["Husets grunnflate","Frukttrær og oliven","Kjøkkenhage","Natur og annet areal"];
const colors = ["#9a583a","#365a39","#b69436","#b5c5a5"];

export function EcoLifePlanner() {
  const [priority,setPriority] = useState(0);
  const [kind, setKind] = useState<PlotKind>("rustico");
  const [urbanLimit, setUrbanLimit] = useState<UrbanLimit>(25);
  const [plans, setPlans] = useState({
    rustico: { area: 10000, allocation: [2,20,5] },
    urbano: { area: 800, allocation: [25,10,5] },
  });
  const current = plans[kind];
  const minArea = current.area;
  const limit = footprintLimit(kind, urbanLimit);
  const maxFootprint = (minArea*limit/100).toLocaleString("nb-NO");
  const shares = sketchShares(current.allocation,limit);
  const remaining = shares[3];
  const [focus,advice,zone] = priorities[priority];
  const scenario = kind === "rustico" ? "Rustikk tomt" : "Urban tomt";
  const [energy, setEnergy] = useState<Energy>("hybrid");
  const [goals, setGoals] = useState<Goal[]>(["garden", "orchard", "natural"]);
  const [water, setWater] = useState(true);
  const [budget, setBudget] = useState("");
  const [amounts, setAmounts] = useState(exampleBudget);
  const [included, setIncluded] = useState(false);
  const project = projectBudget(amounts, included);
  const [copied, setCopied] = useState(false);

  const sizes = shares.map(value=>(minArea*value/100).toLocaleString("nb-NO")+" m²");
  const selectedGoals = goals.map((goal) => goalLabels[goal]);
  const checklist = [
    "Bekreftet planstatus og tillatt bruk for den konkrete tomten",
    "Dokumentert vannforsyning, rettigheter og kapasitet",
    "Adkomst, terreng, naturrestriksjoner og lovlig avløpsløsning",
    ...(energy !== "grid" ? ["Teknisk vurdering av solenergi, batteri og strømnett"] : ["Dokumentert nettilkobling og tilgjengelig strømkapasitet"]),
    ...(goals.includes("garden") || goals.includes("orchard") ? ["Jord, frost, soleksponering og lovlig vann til dyrking"] : []),
    ...(goals.includes("animals") ? ["Lokale regler, registrering og helårs tilsyn for dyrehold"] : []),
    ...(water ? ["Mulighet, tillatelser og økonomi for vannlagring og effektiv vanning"] : []),
  ];
  const recommendedGuides = Array.from(new Set([
    "planlegg-tomten",
    ...(minArea >= 10000 ? ["eksempel-10000m2"] : []),
    ...(goals.includes("garden") ? ["dyrk-egen-mat", "regenerativt-jordbruk"] : []),
    ...(goals.includes("orchard") ? ["regenerativt-jordbruk", "aret-pa-fincaen"] : []),
    ...(goals.includes("animals") ? ["dyr-og-smabruk"] : []),
    ...(energy !== "grid" ? ["solenergi"] : []),
    ...(water ? ["vann"] : []),
  ])).slice(0, 5);
  const summary = [
    "Min Spaniadrøm – innlandet",
    `${scenario} · regneeksempel med inntil ${limit} % grunnflate (${maxFootprint} m²)`,
    focus,
    advice,
    ...sizes.map((size,index)=>uses[index]+": "+size+" ("+shares[index].toLocaleString("nb-NO")+" %)"),
    "Skisse av ønsket bruk, ingen bekreftelse på hva som kan bygges.",
    `Ønsket tomt: minst ${minArea.toLocaleString("nb-NO")} m²`,
    `Energi: ${energyLabels[energy]}`,
    `Bruk av tomten: ${selectedGoals.join(", ") || "Ikke valgt"}`,
    `Vannlagring / effektiv vanning: ${water ? "Prioritert" : "Ikke prioritert"}`,
    budget ? `Maksimal tomtepris: ${Number(budget).toLocaleString("nb-NO")} €` : "Tomtebudsjett: Ikke angitt",
    "",
    "Foreløpig prosjektbudsjett i euro, kun et regneeksempel",
    ...project.lines,
    "Sum oppgitte beløp – " + project.total,
    "Tomme felt er ikke medregnet. Kontroller priser og tillegg i et spesifisert tilbud.",
    "",
    "Dette må undersøkes (ikke bekreftet):",
    ...checklist.map((item) => `- ${item}`),
    "Forutsetter juridisk og teknisk kontroll. Ingen bygge- eller bruksrett er bekreftet.",
  ].join("\n");
  const plotParams = new URLSearchParams({ minArea: String(minArea), source: "ecolife", zoning: kind });
  if (budget && Number(budget) > 0) plotParams.set("maxPrice", budget);

  function toggleGoal(goal: Goal) {
    setGoals((current) => current.includes(goal) ? current.filter((entry) => entry !== goal) : [...current, goal]);
    setCopied(false);
  }

  async function copyPlan() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={styles.planner}>
      <section className={styles.inputs} aria-label="Dine Eco Life-ønsker">
        <div className={styles.field}>
          <h2>1. Hvor mye plass ser du for deg?</h2>
          <label htmlFor="plot-kind">Tomtetype</label>
          <select id="plot-kind" value={kind} onChange={event=>{
            setKind(event.target.value === "urbano" ? "urbano" : "rustico");
            setCopied(false);
          }}>
            <option value="rustico">Rustikk tomt (rústico)</option>
            <option value="urbano">Urban tomt (urbano)</option>
          </select>
          {kind === "urbano" && <>
            <label htmlFor="urban-limit">Eksempel på maksimal grunnflate</label>
            <select id="urban-limit" value={urbanLimit} onChange={event=>{
              const next = Number(event.target.value) as UrbanLimit;
              setUrbanLimit(next);
              setPlans({...plans, urbano: {...current, allocation:[next, ...current.allocation.slice(1)]}});
              setCopied(false);
            }}>
              {urbanLimits.map(rate=><option key={rate} value={rate}>{rate} %</option>)}
            </select>
          </>}
          <label htmlFor="ecolife-area">Ønsket minimumsareal</label>
          <select id="ecolife-area" value={minArea} onChange={event=>{
            setPlans({...plans, [kind]: {...current, area:Number(event.target.value)}});
            setCopied(false);
          }}>
            {plotSizes[kind].map(n=><option key={n} value={n}>{n.toLocaleString("nb-NO")} m²</option>)}
          </select>
          <p className={styles.example}><strong>{limit} % av {minArea.toLocaleString("nb-NO")} m² gir {maxFootprint} m²</strong> i maksimal grunnflate i dette eksempelet.</p>
          {kind === "rustico" ?
            <p className={styles.hint}>I Valencia-regionen kan en frittliggende enebolig på grunn klassifisert som «suelo no urbanizable» bare tillates unntaksvis. Etter <a href="https://www.boe.es/buscar/act.php?id=DOGV-r-2021-90283#a211" target="_blank" rel="noopener noreferrer">artikkel 211.1 b</a> kreves minst 10 000 m² sammenhengende tomt og høyst 2 % bebygd grunnflate. Lokale planer kan være strengere. For Murcia må du sjekke egne regler.</p> :
            <p className={styles.hint}>25, 30 og 35 % er regneeksempler. Sjekk hvilken grense som gjelder for akkurat denne sonen i kommunens reguleringsplan.</p>}
          <p className={styles.hint}>Grunnflate er det bygningen dekker på bakken. Samlet gulvareal, adkomst, uteplass og tillatt bruk må avklares separat. Skissen bekrefter ingen byggerett.</p>
          <label htmlFor="priority">Hva betyr mest i hverdagen?</label>
          <select id="priority" value={priority} onChange={event=>{setPriority(Number(event.target.value));setCopied(false);}}>
            {priorities.map(([title],index)=><option key={title} value={index}>{title}</option>)}
          </select>
          <p className={styles.hint}>{advice}</p>
          <Link className={styles.areaLink} href={`/omrader#${zone}`}>Utforsk aktuelle steder →</Link>
        </div>
        <fieldset className={styles.field}>
          <legend>Fordel plassen på tomten</legend>
          <div className={styles.land} aria-hidden="true">
            {shares.map((share,index)=><span key={uses[index]} style={{width:share+"%",backgroundColor:colors[index]}}/>)}
          </div>
          {shares.map((share,index)=><div key={uses[index]} className={styles.allocation}>
            <label htmlFor={index<3?"share-"+index:undefined}>
              <span style={{backgroundColor:colors[index]}} aria-hidden="true"/>
              {uses[index]} · {share.toLocaleString("nb-NO")} % · {sizes[index]}
            </label>
            {index<3 && <input id={"share-"+index} type="range" min="0" max={Math.min(index===0 ? limit : 100, Math.round((share+remaining)*10)/10)} step="0.1" value={share}
              aria-valuetext={share.toLocaleString("nb-NO")+" prosent, "+sizes[index]}
              onChange={event=>{const amount=Number(event.target.value); setPlans({...plans,[kind]:{...current,allocation:shares.slice(0,3).map((v,i)=>i===index?amount:v)}}); setCopied(false);}}/>}
          </div>)}
          <p className={styles.hint}>Sett av plass til adkomst og uteplass i restarealet. Hvis det er tomt for ledig plass, reduser én andel før du øker en annen.</p>
          {shares[1]>0 && <a className={styles.areaLink} href="https://www.donaanna.com/livet-pa-landet#min-lund">Beregn plass og tid for oliventrær hos Doña Anna ↗</a>}
        </fieldset>
        <fieldset className={styles.field}>
          <legend>2. Hvordan vil du bruke tomten?</legend>
          {(Object.keys(goalLabels) as Goal[]).map((goal) => (
            <label className={styles.check} key={goal}>
              <input type="checkbox" checked={goals.includes(goal)} onChange={() => toggleGoal(goal)} />
              <span>{goalLabels[goal]}</span>
            </label>
          ))}
        </fieldset>
        <fieldset className={styles.field}>
          <legend>3. Hvilken energiløsning ønsker du?</legend>
          {(Object.keys(energyLabels) as Energy[]).map((choice) => (
            <label className={styles.check} key={choice}>
              <input type="radio" name="ecolife-energy" checked={energy === choice} onChange={() => { setEnergy(choice); setCopied(false); }} />
              <span>{energyLabels[choice]}</span>
            </label>
          ))}
        </fieldset>
        <div className={styles.field}>
          <h2>4. Vann og økonomi</h2>
          <label className={styles.check}><input type="checkbox" checked={water} onChange={(event) => { setWater(event.target.checked); setCopied(false); }} /><span>Jeg ønsker å undersøke vannlagring og effektiv vanning</span></label>
          <label htmlFor="ecolife-budget">Maksimal tomtepris i euro (valgfritt)</label>
          <input id="ecolife-budget" type="number" inputMode="numeric" min="0" step="1000" placeholder="For eksempel 60000" value={budget} onChange={(event) => { setBudget(event.target.value); setCopied(false); }} />
          <p className={styles.hint}>Denne grensen gjelder bare tomtesøket. Du kan regne på hele prosjektet nedenfor.</p>
        </div>
        <div className={styles.field} id="budsjett">
          <h2>5. Hva kan prosjektet koste?</h2>
          <p>Endre eksempelet med egne beløp i hele euro. Skriv 0 for å velge bort en post. La feltet stå tomt hvis prisen er ukjent.</p>
          <label className={styles.check}>
            <input type="checkbox" checked={included} onChange={event => { setIncluded(event.target.checked); setCopied(false); }} />
            <span>Tomten er allerede inkludert i boligprisen</span>
          </label>
          <div className={styles.costs}>
            {costs.map(([label], index) => included && index === 0 ? null : (
              <div key={label}>
                <label htmlFor={"cost-" + index}>{label} (€)</label>
                <input type="text" inputMode="numeric" id={"cost-" + index} value={amounts[index]} placeholder="Ikke medregnet"
                  onChange={event => {
                    const value = event.target.value.replace(/\s/g, "");
                    if (!/^\d{0,9}$/.test(value)) return;
                    setAmounts(current => current.map((old, i) => i === index ? value : old));
                    setCopied(false);
                  }} />
              </div>
            ))}
          </div>
          <div className={styles.subtotal} role="status">
            <strong>Sum oppgitte beløp · {project.total}</strong>
            {project.missing.length > 0 && <p>Ikke medregnet – {project.missing.join(", ").toLowerCase()}.</p>}
          </div>
          <p className={styles.hint}>Dette er et regneeksempel. Be om et spesifisert tilbud og sjekk hva som inngår før du legger til egne kostnader. Beløpene påvirker ikke tomtesøket.</p>
          <button type="button" className={styles.restore} onClick={() => { setAmounts(exampleBudget); setIncluded(false); setCopied(false); }}>Tilbakestill regneeksempelet</button>
        </div>
      </section>
      <aside className={styles.result} aria-live="polite">
        <p className={styles.eyebrow}>Din foreløpige Eco Life-profil</p>
        <h2>Fra idé til konkrete krav</h2>
        <dl>
          <div><dt>Viktigst i hverdagen</dt><dd>{focus}</dd></div>
          <div><dt>{scenario} · ønsket grunnflate</dt><dd>{sizes[0]} av {maxFootprint} m² i eksempelet</dd></div>
          <div><dt>Minste tomtestørrelse</dt><dd>{minArea.toLocaleString("nb-NO")} m²</dd></div>
          <div><dt>Budsjett · oppgitte beløp</dt><dd>{project.total}{project.missing.length > 0 ? " + uavklarte poster" : ""}</dd></div>
          <div><dt>Energi</dt><dd>{energyLabels[energy]}</dd></div>
          <div><dt>Bruksønsker</dt><dd>{selectedGoals.join(", ") || "Ingen valgt ennå"}</dd></div>
        </dl>
        <h3>Dette bør kontrolleres før du går videre</h3>
        <ul>{checklist.map((item) => <li key={item}>{item}</li>)}</ul>
        <h3>Guider som passer valgene dine</h3>
        <ul className={styles.guideLinks}>{recommendedGuides.map((guideSlug) => (
          <li key={guideSlug}><Link href={`/selvforsynt-liv/${guideSlug}`}>{guideLabels[guideSlug]}</Link></li>
        ))}</ul>
        <p className={styles.warning}>Søket bruker oppgitt tomtetype, minimumsareal og eventuell makspris. Energi, vann, dyrehold og byggbarhet er ikke verifiserte filtre og må undersøkes separat.</p>
        <Link className={styles.primary} prefetch={false} href={`/tomter?${plotParams.toString()}`}>Se tomter som passer søket <ArrowRight size={18} /></Link>
        <button type="button" className={styles.secondary} onClick={copyPlan}>{copied ? "Plan og sjekkliste er kopiert" : "Kopier plan og sjekkliste"}</button>
        <Link className={styles.contact} href="/#kontakt">Kontakt oss for vurdering av tomt og prosjekt</Link>
        <p className={styles.privacy}>Selve skissen blir i nettleseren. Når du åpner søket, følger tomtetype, areal og eventuell makspris med i lenken. Kopier planen hvis du vil dele den i en henvendelse.</p>
      </aside>
    </div>
  );
}
