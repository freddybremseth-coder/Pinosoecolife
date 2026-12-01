import unittest
from planning_polygon_coverage import coverage_report
X,Y=700000,4300000
def box(x1,y1,x2,y2):
    return [(X+x1,Y+y1),(X+x2,Y+y1),(X+x2,Y+y2),(X+x1,Y+y2),(X+x1,Y+y1)]
def parcel(polygons=None,**extra):
    return dict(source="catastro_gml",identity_verified=True,crs="EPSG:25830",polygons=polygons or [[box(0,0,100,100)]])|extra
def zone(code,polygons,**extra):
    return dict(source="icv_gml",crs="EPSG:25830",municipality="03000",expediente="synthetic",land_class="SNU-C",zone=code,polygons=polygons)|extra
class Coverage(unittest.TestCase):
    def check(self,p,z,**kw):
        return coverage_report(p,z,query_complete=kw.get("query_complete",True))
    def test_two_zones_and_exact_reconciliation(self):
        r=self.check(parcel(),[zone("ZRC-AG",[[box(0,0,60,100)]]),zone("ZRC-FO",[[box(60,0,100,100)]])])
        self.assertEqual(r["status"],"complete_map_coverage")
        self.assertEqual([x["exclusiveM2"] for x in r["coverage"]["zones"]],[6000,4000])
        self.assertFalse(r["buildabilityEstablished"])
    def test_overlap_and_gap_are_not_assigned(self):
        r=self.check(parcel(),[zone("ZRC-AG",[[box(0,0,60,100)]]),zone("ZRC-FO",[[box(40,0,90,100)]])])
        c=r["coverage"]
        self.assertEqual(r["status"],"partial_or_ambiguous_map_coverage")
        self.assertEqual(c["ambiguousM2"],2000)
        self.assertEqual(c["uncoveredM2"],1000)
        self.assertEqual(sum(x["exclusiveM2"] for x in c["zones"]),7000)
    def test_holes_in_both_parcel_and_zone(self):
        p=parcel([[box(0,0,100,100),box(20,20,40,40)]])
        r=self.check(p,[zone("ZRC-AG",[[box(0,0,100,100),box(60,60,70,70)]])])
        self.assertEqual(r["coverage"]["parcelGeometryM2"],9600)
        self.assertEqual(r["coverage"]["uncoveredM2"],100)
    def test_repeated_same_zone_union_not_double_counted(self):
        r=self.check(parcel(),[zone("ZRC-AG",[[box(0,0,80,100)]]),zone("ZRC-AG",[[box(20,0,100,100)]])])
        self.assertEqual(r["coverage"]["ambiguousM2"],0)
        self.assertEqual(r["coverage"]["zones"][0]["exclusiveM2"],10000)
    def test_same_zone_distinct_plans_ambiguous(self):
        r=self.check(parcel(),[zone("ZRC-AG",[[box(0,0,100,100)]]),zone("ZRC-AG",[[box(0,0,100,100)]],expediente="other")])
        self.assertEqual(r["coverage"]["ambiguousM2"],10000)
        self.assertEqual(sum(x["exclusiveM2"] for x in r["coverage"]["zones"]),0)
    def test_disjoint_multipolygon_and_no_coverage(self):
        r=self.check(parcel([[box(0,0,10,10)],[box(20,20,30,30)]]),[])
        self.assertEqual(r["coverage"]["parcelGeometryM2"],200)
        self.assertEqual(r["coverage"]["uncoveredM2"],200)
    def test_unverified_geometry_and_incomplete_query(self):
        self.assertEqual(self.check(parcel(source="fallback_rectangle"),[])["status"],"unresolved")
        self.assertEqual(self.check(parcel(identity_verified=False),[])["status"],"unresolved")
        self.assertEqual(self.check(parcel(),[],query_complete=False)["status"],"unresolved")
        self.assertEqual(self.check(parcel(crs="EPSG:4326"),[])["status"],"unresolved")
    def test_invalid_rings_are_not_repaired(self):
        ring=[(X,Y),(X+100,Y+100),(X,Y+100),(X+100,Y),(X,Y)]
        self.assertEqual(self.check(parcel([[ring]]),[])["status"],"unresolved")
        self.assertEqual(self.check(parcel(),[zone("ZRC-AG",[[box(0,0,100,100)[:-1]]])])["status"],"unresolved")
if __name__=="__main__":unittest.main()
