"""Live whole-parcel test using a published municipal property reference.
No customer or farm references. No production writes or activation.
Reference source: Casa Consistorial de Valencia, project for municipal historical
museum refurbishment, section 1.2.2, printed p.5, 5 November 2018.
https://contrataciondelestado.es/wps/wcm/connect/712d75a1-7a3a-4855-9f03-810963a2a983/DOC20190731133221Pto_basico_y_ejecucion_completo1.pdf
The historic document identifies the sample only; current geometry and zoning
must be returned by the live services.
"""
import json
from datetime import datetime, timezone
from parcel_overlay_report import analyze_reference

def run():
    report=analyze_reference("5724701YJ2752D","46250")
    report.pop("parcelReference",None)
    return report|{"source":"published Valencia municipal building sample","activationAllowed":False}

if __name__=="__main__":
    result=run()|{"checkedAt":datetime.now(timezone.utc).isoformat()}
    print(json.dumps(result,indent=2,allow_nan=False))
    if result["status"] in ("unverified","unresolved"):raise SystemExit(1)
