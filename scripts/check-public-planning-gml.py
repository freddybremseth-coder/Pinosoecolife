"""Public WFS GML diagnostic; no customer inventory, secrets or private parcel data."""
import json
import re
import urllib.parse
import urllib.request
import urllib.error
import xml.etree.ElementTree as ET
import math
import time
from datetime import datetime, timezone

GML = "{http://www.opengis.net/gml/3.2}"
WFS = "{http://www.opengis.net/wfs/2.0}"
CAP = 2_000_000
POINT = (725695.7071590787, 4372210.139829685)  # Public Valencia city centre, EPSG:25830
REF = "3662001TF3136S"  # Catastro manual public example
CRS = "urn:ogc:def:crs:EPSG::25830"

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None

opener = urllib.request.build_opener(NoRedirect())
def local(tag):
    return tag.rsplit("}", 1)[-1]

def fetch_once(base, params):
    try:
        req = urllib.request.Request(base + "?" + urllib.parse.urlencode(params), headers={"Accept":"application/xml,text/xml,application/gml+xml"})
        with opener.open(req, timeout=15) as r:
            body = r.read(CAP + 1)
            meta = {"http":r.status,"size":len(body),"contentType":r.headers.get_content_type()}
        if len(body)>CAP or re.search(br"<!\s*(DOCTYPE|ENTITY)",body,re.I):
            return meta|{"status":"unsafe_or_oversize"},None
        root = ET.fromstring(body)
        if any(local(e.tag) in ("ExceptionReport","ServiceExceptionReport") for e in root.iter()):
            return meta|{"status":"service_exception"},None
        return meta,root
    except urllib.error.HTTPError as e:
        return {"status":"http_error","http":e.code},None
    except OSError:
        return {"status":"transport_failure"},None
    except (ValueError,ET.ParseError):
        return {"status":"parse_failure"},None

def fetch(base, params, *, attempt=fetch_once, pause=time.sleep):
    # At most one retry for temporary upstream errors. Never retry a malformed
    # response, unsupported query, identity mismatch, rate limit or XML exception.
    meta,root=attempt(base,params)
    transient=root is None and (meta.get("status")=="transport_failure" or meta.get("http") in (502,503,504))
    if not transient:
        return meta|{"attempts":1},root
    pause(1)
    meta,root=attempt(base,params)
    return meta|{"attempts":2},root

def crs_ok(s):
    return s in (CRS,"EPSG:25830","EPSG::25830","http://www.opengis.net/def/crs/EPSG/0/25830")

def rings_in(poly, inherited_crs):
    crs=poly.get("srsName",inherited_crs)
    if not crs_ok(crs): raise ValueError("unverified_crs")
    rings=[]
    for role in ("exterior","interior"):
        wrappers=poly.findall(GML+role)
        if role=="exterior" and len(wrappers)!=1: raise ValueError("missing_exterior")
        for wrapper in wrappers:
            ring=wrapper.find(GML+"LinearRing")
            if ring is None: raise ValueError("unsupported_ring")
            pos=ring.findall(GML+"posList")
            if len(pos)!=1 or not pos[0].text: raise ValueError("unsupported_coordinates")
            if not crs_ok(pos[0].get("srsName",ring.get("srsName",crs))): raise ValueError("unverified_ring_crs")
            if pos[0].get("srsDimension",ring.get("srsDimension",poly.get("srsDimension","2")))!="2": raise ValueError("unsupported_dimension")
            v=list(map(float,pos[0].text.split()))
            if len(v)<8 or len(v)%2 or len(v)>200000 or not all(math.isfinite(x) for x in v): raise ValueError("invalid_coordinates")
            xy=list(zip(v[::2],v[1::2]))
            if xy[0]!=xy[-1] or len(set(xy[:-1]))<3: raise ValueError("unclosed_or_degenerate")
            if any(not (100000<x<950000 and 3000000<y<5000000) for x,y in xy): raise ValueError("unexpected_coordinate_range")
            rings.append(xy)
    return rings

def polygons(feature):
    result=[]
    # Carry explicit CRS down from MultiSurface/Surface to the individual Polygon.
    def walk(e,crs=None):
        crs=e.get("srsName",crs)
        if e.tag in (GML+"Polygon",GML+"PolygonPatch"):
            result.append(rings_in(e,crs));return
        for child in e: walk(child,crs)
    walk(feature)
    if not result: raise ValueError("no_supported_polygon")
    return result

def inside_ring(ring,p):
    x,y=p;inside=False
    for (x1,y1),(x2,y2) in zip(ring,ring[1:]):
        if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1:inside=not inside
    return inside

def contains(poly,p):
    return inside_ring(poly[0],p) and not any(inside_ring(h,p) for h in poly[1:])

def members(root):
    if root.tag!=WFS+"FeatureCollection":raise ValueError("unexpected_collection")
    rows=[]
    for m in root.findall(WFS+"member"):
        if len(m)!=1:raise ValueError("invalid_member")
        rows.append(m[0])
    count=root.get("numberMatched")
    if count is not None and count!="unknown" and int(count)!=len(rows):raise ValueError("truncated")
    if len(rows)>=12:raise ValueError("feature_limit")
    return rows

def fields(feature):
    out={}
    for c in feature:
        if len(c)==0 and c.text:
            out[local(c.tag).upper()]=c.text.strip()
    return out

def probe_planning():
    x,y=POINT
    meta,root=fetch("https://terramapas.icv.gva.es/0702_Planeamiento",{
      "service":"WFS","version":"2.0.0","request":"GetFeature","typeNames":"Planeamiento.Zonificacion",
      "srsName":CRS,"count":"12","bbox":f"{x-2},{y-2},{x+2},{y+2},{CRS}"})
    if root is None:return meta|{"verified":False}
    try:
        rows=members(root); hits=[]
        for f in rows:
            if any(contains(poly,POINT) for poly in polygons(f)):hits.append(fields(f))
        keys=["NOMS_MUN","COD_INE_MUN","EXPEDIENTE","CLAS_SUELO","ZON_SUELO"]
        complete=len(hits)==1 and all(hits[0].get(k) for k in keys)
        municipal_match=complete and hits[0]["COD_INE_MUN"]=="46250"
        return meta|{"verified":bool(municipal_match),"featureCount":len(rows),"pointHits":len(hits),"requiredAttributesPresent":bool(complete),"publicMunicipalityMatches":bool(municipal_match),"publicMunicipalityCode":hits[0].get("COD_INE_MUN") if len(hits)==1 and re.fullmatch(r"\d{5}",hits[0].get("COD_INE_MUN","")) else None,"classCode":hits[0].get("CLAS_SUELO") if len(hits)==1 and re.fullmatch(r"[A-Z-]{1,12}",hits[0].get("CLAS_SUELO","")) else None,"zoneCode":hits[0].get("ZON_SUELO") if len(hits)==1 and re.fullmatch(r"[A-Z-]{1,20}",hits[0].get("ZON_SUELO","")) else None,"geometryFormat":"GML","crs":"EPSG:25830","attributeNames":sorted(hits[0].keys()) if len(hits)==1 else []}
    except (ValueError,TypeError,OverflowError) as e:
        return meta|{"verified":False,"status":"geometry_or_schema_unverified","root":local(root.tag),"memberCount":len(root.findall(WFS+"member")),"reason":str(e) if str(e) in ("unverified_crs","missing_exterior","unsupported_ring","unsupported_coordinates","unverified_ring_crs","unsupported_dimension","invalid_coordinates","unclosed_or_degenerate","unexpected_coordinate_range","no_supported_polygon","unexpected_collection","invalid_member","truncated","feature_limit") else "invalid_data"}

def probe_catastro():
    meta,root=fetch("https://ovc.catastro.meh.es/INSPIRE/wfsCP.aspx",{"service":"WFS","version":"2.0.0","request":"GetFeature","STOREDQUERY_ID":"GetParcel","refcat":REF,"srsname":"EPSG::25830"})
    if root is None:return meta|{"verified":False}
    try:
        rows=members(root)
        parcels=[f for f in rows if local(f.tag)=="CadastralParcel"]
        if len(parcels)!=1:raise ValueError("parcel_count")
        refs=[e.text.strip() for e in parcels[0].iter() if local(e.tag)=="nationalCadastralReference" and e.text]
        if refs!=[REF]:raise ValueError("reference_mismatch")
        p=polygons(parcels[0])
        return meta|{"verified":True,"parcelCount":1,"referenceMatches":True,"polygonCount":len(p),"ringCount":sum(len(r) for r in p),"vertexCount":sum(len(ring) for poly in p for ring in poly),"crs":"EPSG:25830"}
    except (ValueError,TypeError,OverflowError):
        return meta|{"verified":False,"status":"geometry_or_identity_unverified","root":local(root.tag),"memberCount":len(root.findall(WFS+"member"))}

if __name__=="__main__":
    result={"checkedAt":datetime.now(timezone.utc).isoformat(),"planning":probe_planning(),"catastro":probe_catastro(),"activationAllowed":False}
    print(json.dumps(result,indent=2))
    if not (result["planning"]["verified"] and result["catastro"]["verified"]):raise SystemExit(1)
