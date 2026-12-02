import type { PlotUtilityProfile, UtilityFact } from "@/lib/planning/plot-utilities";
import styles from "./PlotEcoLifeStatus.module.css";

type Props = {
  area?: number;
  zoning?: string;
  utilities: PlotUtilityProfile;
  hasCatastro: boolean;
  catastroReference?: string;
  municipality?: string | null;
  municipalityInferred?: boolean;
  polygon?: string | number;
  parcel?: string | number;
  price?: number;
};

type Status = "reported" | "unknown" | "review";

function StatusRow({ label, status, explanation, value, facts }: { label: string; status: Status; explanation: string; value?: string; facts?: UtilityFact[] }) {
  const statusLabels: Record<Status, string> = {
    reported: "Oppgitt – ikke verifisert",
    unknown: "Ikke dokumentert i oversikten",
    review: "Må undersøkes",
  };

  return (
    <div className={styles.row}>
      <div className={styles.label}>{label}</div>
      <div>
        <span className={`${styles.badge} ${styles[status]}`}>{statusLabels[status]}</span>
        {value&&<p><strong>{value}</strong></p>}
        {facts?.map(f=><p key={f.label}><strong>{f.label}</strong></p>)}
        <p>{explanation}</p>
      </div>
    </div>
  );
}

export function PlotEcoLifeStatus({ area, zoning, utilities, hasCatastro, catastroReference, municipality, municipalityInferred, polygon, parcel, price }: Props) {
  const utilityStatus=(facts:UtilityFact[]):Status=>!facts.length?"unknown":facts.some(f=>f.state!=="reported")?"review":"reported";
  const utilitySource=utilities.source==="google_maps"?"Kilde: Google Maps-import / tomteregister. ":"Kilde: tomteregister. ";
  const validArea=typeof area==="number"&&Number.isFinite(area)&&area>0;
  const validPrice=typeof price==="number"&&Number.isFinite(price)&&price>0;
  const unitPrice=validArea&&validPrice?`${(price!/area!).toLocaleString("nb-NO",{maximumFractionDigits:2,minimumFractionDigits:2})} €/m²`:undefined;
  return (
    <details className={styles.details}>
      <summary>Eco Life-kontrollprofil – hva vet vi om tomten?</summary>
      <div className={styles.body}>
        <p className={styles.intro}>Dette er en oversikt over opplysninger i annonser og importerte data. «Oppgitt» betyr ikke at en fagperson har kontrollert forholdet. Ingen av punktene nedenfor er godkjennelser eller garantier.</p>
        {municipality&&<StatusRow label="Kommune" status="reported" value={municipality+(municipalityInferred?" · fra Catastro-referanse":" · registrert navn")} explanation="Kommunens planmateriale vises separat. Parsellidentitet og sone må bekreftes."/>}
        <StatusRow label="Areal" status={validArea ? "reported" : "unknown"} value={validArea?`${area!.toLocaleString("nb-NO")} m²`:undefined} explanation="Sammenlign oppgitt areal med Catastro, registrering og faktisk avgrensning." />
        {validPrice&&<StatusRow label="Pris" status="reported" value={`${price!.toLocaleString("nb-NO")} €${unitPrice?" · "+unitPrice:""}`} explanation="Oppgitt salgspris. Pris per m² er beregnet fra oppgitt pris og areal."/>}
        <StatusRow label="Regulering" status={zoning ? "reported" : "unknown"} value={zoning} explanation="Klassifisering fra tomtedata/annonsetekst. Gjeldende kommunal planstatus må bekreftes." />
        <StatusRow label="Vann" status={utilityStatus(utilities.water)} facts={utilities.water} explanation={utilitySource+"Kontroller lovlig forsyning, vannrett, vannkvalitet og kapasitet. Et rensesystem er ikke dokumentasjon på drikkevannstilkobling."} />
        <StatusRow label="Strøm" status={utilityStatus(utilities.electricity)} facts={utilities.electricity} explanation={utilitySource+"Kontroller nettilkobling og kapasitet. Solcelleanlegg og batterier er en egen løsning; avklar hva som inngår i tilbudet."} />
        <StatusRow label="Adkomst" status={utilityStatus(utilities.access)} facts={utilities.access} explanation={utilitySource+"Lovlig adkomst og eventuell veirett må undersøkes."} />
        <StatusRow label="Catastro" status={hasCatastro ? "reported" : "unknown"} value={[catastroReference,polygon&&parcel?`Polígono ${polygon} / Parcela ${parcel}`:null].filter(Boolean).join(" · ")||undefined} explanation="Catastro kan identifisere tomten, men er ikke i seg selv bevis for byggerett." />
        <StatusRow label="Byggbarhet" status="review" explanation="Kommunal planstatus, byggegrenser, vern, vann og avløp krever individuell vurdering." />
        <StatusRow label="Dyrking og dyrehold" status="review" explanation="Jord, vann, klima, arealbruk og lokale tillatelser må avklares for ønsket aktivitet." />
      </div>
    </details>
  );
}
