import unittest
import xml.etree.ElementTree as ET
from parcel_overlay_report import analyze_reference, CAT, ICV, gml
REF="03019A00700042"
INE="03019"
def collection(items,count=None):
    n=len(items) if count is None else count
    return ET.fromstring(f'<wfs:FeatureCollection xmlns:wfs="http://www.opengis.net/wfs/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:cp="urn:test:cp" xmlns:p="urn:test:planning" numberMatched="{n}" numberReturned="{len(items)}">'+''.join(f'<wfs:member>{x}</wfs:member>' for x in items)+'</wfs:FeatureCollection>')
def geometry(x1,x2):
    points=f"{x1} 4300000 {x2} 4300000 {x2} 4300100 {x1} 4300100 {x1} 4300000"
    return f'<gml:Polygon srsName="urn:ogc:def:crs:EPSG::25830"><gml:exterior><gml:LinearRing><gml:posList>{points}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon>'
def cat(ref=REF):
    return f'<cp:CadastralParcel><cp:nationalCadastralReference>{ref}</cp:nationalCadastralReference><cp:geometry>{geometry(700000,700100)}</cp:geometry></cp:CadastralParcel>'
def zone(code,x1,x2,ine=INE):
    return f'<p:Zonificacion><p:COD_INE_MUN>{ine}</p:COD_INE_MUN><p:EXPEDIENTE>synthetic</p:EXPEDIENTE><p:CLAS_SUELO>SNU-C</p:CLAS_SUELO><p:ZON_SUELO>{code}</p:ZON_SUELO><p:geometry>{geometry(x1,x2)}</p:geometry></p:Zonificacion>'
class Runner(unittest.TestCase):
    def execute(self,cat_root,zone_root,ref=REF,ine=INE):
        self.calls=[]
        def fetch(endpoint,params):
            self.calls.append((endpoint,params))
            return {"http":200},cat_root if endpoint==CAT else zone_root
        return analyze_reference(ref,ine,fetch)
    def test_exact_parcel_and_two_zones(self):
        r=self.execute(collection([cat()]),collection([zone("ZRC-AG",700000,700060),zone("ZRC-FO",700060,700100)]))
        self.assertEqual(r["status"],"complete_map_coverage")
        self.assertEqual(r["parcelReference"],REF)
        self.assertEqual(r["analysis"]["coverage"]["parcelGeometryM2"],10000)
        self.assertEqual([x["exclusiveM2"] for x in r["analysis"]["coverage"]["zones"]],[6000,4000])
        self.assertFalse(r["analysis"]["buildabilityEstablished"])
        self.assertFalse(r["activationAllowed"])
        self.assertEqual(self.calls[1][0],ICV)
        self.assertTrue(self.calls[1][1]["bbox"].startswith("699999.0,4299999.0,700101.0,4300101.0,"))
    def test_wrong_parcel_stops_before_zone_query(self):
        r=self.execute(collection([cat("03019A00700043")]),collection([]))
        self.assertEqual(r["stage"],"catastro_identity_mismatch")
        self.assertEqual(len(self.calls),1)
    def test_truncated_zone_response_is_unverified(self):
        r=self.execute(collection([cat()]),collection([zone("ZRC-AG",700000,700100)],count=2))
        self.assertEqual(r["stage"],"planning_coverage_unverified")
    def test_municipality_mismatch(self):
        r=self.execute(collection([cat()]),collection([zone("ZRC-AG",700000,700100,"03043")]))
        self.assertEqual(r["stage"],"planning_municipality_mismatch")
    def test_missing_zone_evidence(self):
        r=self.execute(collection([cat()]),collection([]))
        self.assertEqual(r["stage"],"no_municipality_evidence")
    def test_invalid_reference_never_fetches(self):
        r=self.execute(None,None,ref="https://invalid")
        self.assertEqual(r["stage"],"invalid_reference")
        self.assertEqual(self.calls,[])
class FetchRetry(unittest.TestCase):
    def test_one_retry_for_transient_error(self):
        calls=[]
        root=collection([cat()])
        def attempt(*args):
            calls.append(args)
            return ({"http":503},None) if len(calls)==1 else ({"http":200},root)
        meta,result=gml.fetch(CAT,{},attempt=attempt,pause=lambda _:None)
        self.assertEqual(len(calls),2)
        self.assertEqual(meta["attempts"],2)
        self.assertIs(result,root)
    def test_no_retry_for_protocol_or_parse_failure(self):
        for error in [{"http":400},{"http":429},{"status":"service_exception"},{"status":"parse_failure"}]:
            calls=[]
            def attempt(*args):
                calls.append(args)
                return error,None
            meta,result=gml.fetch(CAT,{},attempt=attempt,pause=lambda _:None)
            self.assertEqual(len(calls),1)
            self.assertEqual(meta["attempts"],1)
            self.assertIsNone(result)
    def test_retry_limit(self):
        calls=[]
        def attempt(*args):
            calls.append(args)
            return {"status":"transport_failure"},None
        meta,result=gml.fetch(CAT,{},attempt=attempt,pause=lambda _:None)
        self.assertEqual(len(calls),2)
        self.assertEqual(meta["attempts"],2)
        self.assertIsNone(result)
if __name__=="__main__":unittest.main()
