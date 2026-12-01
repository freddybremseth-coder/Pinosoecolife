"""Live proof of overlap at a generic public Valencia city centre point.
No private input, raw coordinates, owner data or geometry output; no production writes.
"""
import importlib.util
import pathlib
import re
import json
from datetime import datetime, timezone
from shapely.geometry import Point
from planning_polygon_coverage import checked_geometry,coverage_report
spec=importlib.util.spec_from_file_location("public_gml",pathlib.Path(__file__).with_name("check-public-planning-gml.py"))
gml=importlib.util.module_from_spec(spec);spec.loader.exec_module(gml)
CAT="https://ovc.catastro.meh.es/INSPIRE/wfsCP.aspx"
ICV="https://terramapas.icv.gva.es/0702_Planeamiento"
CRS="EPSG:25830"
def fail(stage,meta=None):
    return {"status":"unverified","stage":stage,"sourceResponse":meta,"activationAllowed":False}
def bbox_query(endpoint,typename,bounds):
    return gml.fetch(endpoint,{"service":"WFS","version":"2.0.0","request":"GetFeature","typeNames":typename,"srsName":gml.CRS,"count":"12","bbox":",".join(map(str,bounds))+","+gml.CRS})
def complete_members(root):
    rows=gml.members(root)
    count=root.get("numberMatched")
    if count is None or not count.isdecimal() or int(count)!=len(rows):
        raise ValueError("coverage_count_unverified")
    returned=root.get("numberReturned")
    if returned is not None and (not returned.isdecimal() or int(returned)!=len(rows)):
        raise ValueError("returned_count_mismatch")
    if root.get("next"):
        raise ValueError("pagination_required")
    return rows
def reference(f):
    r=[e.text.strip() for e in f.iter() if gml.local(e.tag)=="nationalCadastralReference" and e.text]
    if len(r)!=1 or not re.fullmatch(r"[A-Z0-9]{14}",r[0]):
        raise ValueError("parcel_reference_unverified")
    return r[0]
def run():
    x,y=gml.POINT
    point=Point(x,y)
    m,root=bbox_query(CAT,"cp:CadastralParcel",(x-1,y-1,x+1,y+1))
    if root is None:return fail("catastro_point_query",m)
    try:
        # Only one actual interior hit is acceptable; a boundary is not interior.
        hits=[f for f in complete_members(root) if gml.local(f.tag)=="CadastralParcel" and checked_geometry(gml.polygons(f)).contains(point)]
        if len(hits)!=1:return fail("public_parcel_not_unique",m)
        ref=reference(hits[0])
    except (ValueError,TypeError,OverflowError):
        return fail("catastro_point_coverage_unverified",m)
    m,root=gml.fetch(CAT,{"service":"WFS","version":"2.0.0","request":"GetFeature","STOREDQUERY_ID":"GetParcel","refcat":ref,"srsname":"EPSG::25830"})
    if root is None:return fail("catastro_getparcel",m)
    try:
        parcels=[f for f in complete_members(root) if gml.local(f.tag)=="CadastralParcel"]
        if len(parcels)!=1 or reference(parcels[0])!=ref:return fail("catastro_identity_mismatch",m)
        rings=gml.polygons(parcels[0]);shape=checked_geometry(rings)
        if not shape.contains(point):return fail("catastro_point_not_inside_returned_parcel",m)
        x1,y1,x2,y2=shape.bounds
        if x2-x1>1000 or y2-y1>1000:return fail("public_sample_extent_limit",m)
    except (ValueError,TypeError,OverflowError):
        return fail("catastro_geometry_unverified",m)
    m,root=bbox_query(ICV,"Planeamiento.Zonificacion",(x1-1,y1-1,x2+1,y2+1))
    if root is None:return fail("planning_bbox_query",m)
    try:
        rows=complete_members(root)
        features=[]
        for f in rows:
            a=gml.fields(f)
            features.append({"source":"icv_gml","crs":CRS,"polygons":gml.polygons(f),"municipality":a.get("COD_INE_MUN"),"expediente":a.get("EXPEDIENTE"),"land_class":a.get("CLAS_SUELO"),"zone":a.get("ZON_SUELO")})
        if any(f["municipality"]!="46250" for f in features):
            return fail("planning_municipality_mismatch",m)
        result=coverage_report({"source":"catastro_gml","crs":CRS,"identity_verified":True,"polygons":rings},features,query_complete=True)
        return {"status":result["status"],"analysis":result,"sourceFeatureCount":len(rows),"source":"public Valencia test point","activationAllowed":False}
    except (ValueError,TypeError,OverflowError):
        return fail("planning_coverage_unverified",m)
if __name__=="__main__":
    result=run()|{"checkedAt":datetime.now(timezone.utc).isoformat()}
    print(json.dumps(result,indent=2))
    if result["status"] in ("unverified","unresolved"):raise SystemExit(1)
