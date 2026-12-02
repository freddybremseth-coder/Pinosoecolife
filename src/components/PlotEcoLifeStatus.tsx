import styles from "./PlotEcoLifeStatus.module.css";

type Props = {
  area?: number;
  zoning?: string;
  waterReported: boolean;
  electricityReported: boolean;
  roadReported: boolean;
  hasCatastro: boolean;
  catastroReference?: string;
  municipality?: string | null;
  municipalityInferred?: boolean;
  polygon?: string | number;
  parcel?: string | number;
  price?: number;
};

type Status = "reported" | "unknown" | "review";

function StatusRow({ label, status, explanation, value }: { label: string; status: Status; explanation: string; value?: string }) {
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
        <p>{explanation}</p>
      </div>
    </div>
  );
}

export function PlotEcoLifeStatus({ area, zoning, waterReported, electricityReported, roadReported, hasCatastro, catastroReference, municipality, municipalityInferred, polygon, parcel, price }: Props) {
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
        <StatusRow label="Vann" status={waterReported ? "reported" : "unknown"} value={waterReported?"Vann oppgitt":undefined} explanation="Krev dokumentasjon på lovlig forsyning, rettigheter, vannkvalitet og kapasitet." />
        <StatusRow label="Strøm" status={electricityReported ? "reported" : "unknown"} value={electricityReported?"Strøm oppgitt":undefined} explanation="Kontroller tilkoblingsmulighet, kapasitet og kostnader; solenergi krever egen teknisk vurdering." />
        <StatusRow label="Adkomst" status={roadReported ? "reported" : "unknown"} value={roadReported?"Adkomst oppgitt":undefined} explanation="Lovlig adkomst og eventuell veirett må undersøkes." />
        <StatusRow label="Catastro" status={hasCatastro ? "reported" : "unknown"} value={[catastroReference,polygon&&parcel?`Polígono ${polygon} / Parcela ${parcel}`:null].filter(Boolean).join(" · ")||undefined} explanation="Catastro kan identifisere tomten, men er ikke i seg selv bevis for byggerett." />
        <StatusRow label="Byggbarhet" status="review" explanation="Kommunal planstatus, byggegrenser, vern, vann og avløp krever individuell vurdering." />
        <StatusRow label="Dyrking og dyrehold" status="review" explanation="Jord, vann, klima, arealbruk og lokale tillatelser må avklares for ønsket aktivitet." />
      </div>
    </details>
  );
}
