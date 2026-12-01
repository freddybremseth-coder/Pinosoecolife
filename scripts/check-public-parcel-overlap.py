"""Live proof of overlap at a generic public Valencia city centre point.
No private input, raw coordinates, owner data or geometry output; no production writes.
"""
import importlib.util
import pathlib
import re
import json
from datetime import datetime, timezone
from shapely.geometry import Point
from planning_polygon_coverage import checked_geometry
from parcel_overlay_report import analyze_reference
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
    # DGC official WFS manual p.5: dot-qualified typename and four bbox coordinates.
    m,root=gml.fetch(CAT,{"service":"wfs","request":"getfeature","Typenames":"cp.cadastralparcel","SRSname":"EPSG::25830","bbox":",".join(map(str,(x-10,y-10,x+10,y+10)))})
    if root is None:return fail("catastro_point_query",m)
    try:
        # The public point may be on a road. Select the nearest verified parcel in
        # the small search window, not a purported parcel containing the point.
        candidates=[]
        for f in complete_members(root):
            if gml.local(f.tag)!="CadastralParcel":continue
            shape=checked_geometry(gml.polygons(f))
            distance=shape.distance(point)
            if distance<=15:
                candidates.append((distance,reference(f)))
        if not candidates:return fail("no_public_parcel_in_sample_window",m)
        _,ref=min(candidates)
    except (ValueError,TypeError,OverflowError):
        return fail("catastro_point_coverage_unverified",m)
    # Use the same exact-reference code path as future private analyses.
    report=analyze_reference(ref,"46250")
    # No parcel identifier or raw geometry in public CI logs.
    report.pop("parcelReference",None)
    return report|{"source":"public Valencia test window","activationAllowed":False}
if __name__=="__main__":
    result=run()|{"checkedAt":datetime.now(timezone.utc).isoformat()}
    print(json.dumps(result,indent=2))
    if result["status"] in ("unverified","unresolved"):raise SystemExit(1)
