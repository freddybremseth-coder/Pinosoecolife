"""Development-only projected polygon coverage analysis. No inferred legal rights.
Inputs must be independently identified, complete EPSG:25830 polygon sources.
Never accept approximate display rectangles or repair invalid polygons silently.
"""
from collections import defaultdict
import math
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely.errors import GEOSException

CRS="EPSG:25830"
MAX_FEATURES=200
MAX_VERTICES=200000

def checked_geometry(polygons):
    if not isinstance(polygons,(list,tuple)) or not polygons or len(polygons)>200:
        raise ValueError("invalid_polygon_collection")
    parts=[]
    total=0
    for rings in polygons:
        if not isinstance(rings,(list,tuple)) or not rings or len(rings)>256:
            raise ValueError("invalid_rings")
        for ring in rings:
            if not isinstance(ring,(tuple,list)) or len(ring)<4:
                raise ValueError("invalid_ring")
            total+=len(ring)
            if total>MAX_VERTICES: raise ValueError("vertex_limit")
            for point in ring:
                if not isinstance(point,(list,tuple)) or len(point)!=2 or not all(isinstance(v,(int,float)) and not isinstance(v,bool) and math.isfinite(v) for v in point):
                    raise ValueError("invalid_coordinate")
                if not (100000<point[0]<950000 and 3000000<point[1]<5000000):
                    raise ValueError("coordinate_outside_projected_range")
            if tuple(ring[0])!=tuple(ring[-1]):
                raise ValueError("unclosed_ring")
        p=Polygon(rings[0],rings[1:])
        if not p.is_valid or p.is_empty or not math.isfinite(p.area) or p.area<=0:
            raise ValueError("invalid_polygon_topology")
        parts.append(p)
    g=parts[0] if len(parts)==1 else MultiPolygon(parts)
    if not g.is_valid: raise ValueError("invalid_multipolygon_topology")
    return g

def unresolved(reason):
    return {"status":"unresolved","reason":reason,"buildabilityEstablished":False,"legalAreaEstablished":False,"coverage":None}

def coverage_report(parcel,features,*,query_complete):
    """Report gaps and overlaps separately. Never sum overlapping zones as usable land.
    The input verification flags are preconditions for this calculation, not authentication.
    """
    if query_complete is not True:
        return unresolved("incomplete_query")
    if not isinstance(parcel,dict) or parcel.get("source")!="catastro_gml" or parcel.get("identity_verified") is not True or parcel.get("crs")!=CRS:
        return unresolved("parcel_identity_or_geometry_unverified")
    if not isinstance(features,list) or len(features)>MAX_FEATURES:
        return unresolved("feature_limit")
    try:
        g=checked_geometry(parcel.get("polygons"))
        groups=defaultdict(list)
        for f in features:
            if not isinstance(f,dict) or f.get("source")!="icv_gml" or f.get("crs")!=CRS:
                return unresolved("zone_geometry_unverified")
            key=tuple(f.get(k) for k in ("municipality","expediente","land_class","zone"))
            if not all(isinstance(x,str) and x.strip() and len(x)<=160 for x in key):
                return unresolved("zone_identity_missing")
            cut=g.intersection(checked_geometry(f.get("polygons")))
            if cut.area>0:groups[key].append(cut)
        merged={key:unary_union(parts) for key,parts in groups.items()}
        cover=unary_union(list(merged.values()))
        # Count area covered by multiple distinct plan/zone identities only once.
        # Iterative accumulation avoids an O(n^2) intersection matrix.
        seen=unary_union([])
        ambiguous=unary_union([])
        for part in merged.values():
            ambiguous=ambiguous.union(seen.intersection(part))
            seen=seen.union(part)
        rows=[]
        for key,part in sorted(merged.items()):
            exclusive=part.difference(ambiguous).area
            rows.append(dict(zip(("municipality","expediente","land_class","zone"),key))|{"reportedIntersectionM2":part.area,"exclusiveM2":exclusive,"ambiguousM2":part.intersection(ambiguous).area,"exclusivePct":100*exclusive/g.area})
        gap=g.difference(cover).area
        overlap=ambiguous.area
        # Exact classification remains conservative; do not hide tiny gaps.
        status="complete_map_coverage" if gap<=1e-8 and overlap<=1e-8 else "partial_or_ambiguous_map_coverage"
        if abs(sum(x["exclusiveM2"] for x in rows)+gap+overlap-g.area)>max(1e-6,g.area*1e-9):
            return unresolved("area_reconciliation_failed")
        return {"status":status,"reason":None,"buildabilityEstablished":False,"legalAreaEstablished":False,"coverage":{"parcelGeometryM2":g.area,"coveredM2":cover.area,"uncoveredM2":gap,"ambiguousM2":overlap,"zones":rows}}
    except (ValueError,TypeError,GEOSException,OverflowError):
        return unresolved("invalid_geometry_or_topology")
