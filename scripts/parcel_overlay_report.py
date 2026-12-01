"""Private, read-only parcel overlay runner. Explicit reference and INE required.
Run from an authorized local environment, not with private refs in public CI.
JSON output is evidence for manual review, not proof of legal rights.
"""
import argparse
import importlib.util
import pathlib
import json
import re
from datetime import datetime, timezone
from planning_polygon_coverage import checked_geometry, coverage_report
from shapely.errors import GEOSException

spec=importlib.util.spec_from_file_location("public_gml",pathlib.Path(__file__).with_name("check-public-planning-gml.py"))
gml=importlib.util.module_from_spec(spec);spec.loader.exec_module(gml)
CAT="https://ovc.catastro.meh.es/INSPIRE/wfsCP.aspx"
ICV="https://terramapas.icv.gva.es/0702_Planeamiento"
CRS="EPSG:25830"

def complete_members(root):
    rows=gml.members(root)
    n=root.get("numberMatched")
    r=root.get("numberReturned")
    if n is None or not n.isdecimal() or int(n)!=len(rows):
        raise ValueError("coverage_count_unverified")
    if r is not None and (not r.isdecimal() or int(r)!=len(rows)):
        raise ValueError("returned_count_mismatch")
    if root.get("next"):
        raise ValueError("pagination_required")
    return rows

def reference(f):
    refs=[e.text.strip() for e in f.iter() if gml.local(e.tag)=="nationalCadastralReference" and e.text]
    if len(refs)!=1 or not re.fullmatch(r"[A-Z0-9]{14}",refs[0]):
        raise ValueError("parcel_reference_unverified")
    return refs[0]

def analyze_reference(ref,ine,fetch=gml.fetch):
    def fail(stage,meta=None):
        return {"schemaVersion":"parcel-overlay-v1","status":"unverified","stage":stage,"sourceResponse":meta,"activationAllowed":False,"buildabilityEstablished":False}
    if not isinstance(ref,str) or not re.fullmatch(r"(?:\d{5}[A-Z]\d{8}|\d{7}[A-Z]{2}\d{4}[A-Z])",ref):
        return fail("invalid_reference")
    if not isinstance(ine,str) or not re.fullmatch(r"(?:03|12|46)\d{3}",ine):
        return fail("invalid_valencia_municipality")
    meta,root=fetch(CAT,{"service":"WFS","version":"2.0.0","request":"GetFeature","STOREDQUERY_ID":"GetParcel","refcat":ref,"srsname":"EPSG::25830"})
    if root is None:return fail("catastro_getparcel",meta)
    try:
        rows=complete_members(root)
        parcels=[f for f in rows if gml.local(f.tag)=="CadastralParcel"]
        if len(parcels)!=1 or reference(parcels[0])!=ref:return fail("catastro_identity_mismatch",meta)
        rings=gml.polygons(parcels[0])
        shape=checked_geometry(rings)
        x1,y1,x2,y2=shape.bounds
        if x2-x1>2000 or y2-y1>2000:return fail("parcel_extent_limit",meta)
    except (ValueError,TypeError,OverflowError,GEOSException):
        return fail("catastro_geometry_unverified",meta)
    meta,root=fetch(ICV,{"service":"WFS","version":"2.0.0","request":"GetFeature","typeNames":"Planeamiento.Zonificacion","srsName":gml.CRS,"count":"12","bbox":",".join(map(str,(x1-1,y1-1,x2+1,y2+1)))+","+gml.CRS})
    if root is None:return fail("planning_bbox_query",meta)
    try:
        rows=complete_members(root)
        features=[]
        for f in rows:
            a=gml.fields(f)
            # Do not silently drop a cross-municipal or unidentified map feature.
            if a.get("COD_INE_MUN")!=ine:return fail("planning_municipality_mismatch",meta)
            features.append({"source":"icv_gml","crs":CRS,"polygons":gml.polygons(f),"municipality":a.get("COD_INE_MUN"),"expediente":a.get("EXPEDIENTE"),"land_class":a.get("CLAS_SUELO"),"zone":a.get("ZON_SUELO")})
        if not features:return fail("no_municipality_evidence",meta)
        result=coverage_report({"source":"catastro_gml","crs":CRS,"identity_verified":True,"polygons":rings},features,query_complete=True)
        if result["status"]=="unresolved":return fail(result["reason"],meta)
        return {"schemaVersion":"parcel-overlay-v1","status":result["status"],"parcelReference":ref,"municipalityCode":ine,"checkedAt":datetime.now(timezone.utc).isoformat(),"crs":CRS,"sources":{"parcel":CAT,"planning":ICV},"sourceFeatureCount":len(rows),"analysis":result,"activationAllowed":False}
    except (ValueError,TypeError,OverflowError,GEOSException):
        return fail("planning_coverage_unverified",meta)

if __name__=="__main__":
    p=argparse.ArgumentParser(description="Read-only geographic evidence; keep results private.")
    p.add_argument("--reference",required=True)
    p.add_argument("--ine",required=True)
    args=p.parse_args()
    report=analyze_reference(args.reference.strip().upper(),args.ine.strip())
    print(json.dumps(report,indent=2,allow_nan=False))
    if report["status"]=="unverified":raise SystemExit(1)
