import json
import unittest
from api.overlay import process,slot

# Synthetic credential only; never read actual environment or contact the network.
ENV={"PARCEL_OVERLAY_SERVICE_ENABLED":"true","PARCEL_OVERLAY_SERVICE_TOKEN":"synthetic-test-secret-not-real-00000000"}
HEAD={"Authorization":"Bearer "+ENV["PARCEL_OVERLAY_SERVICE_TOKEN"],"Content-Type":"application/json"}
SAMPLE={"parcelReference":"5724701YJ2752D","municipalityCode":"46250"}
class Adapter(unittest.TestCase):
    def call(self,body=SAMPLE,headers=HEAD,env=ENV,analyze=None):
        def forbidden(*args):self.fail("Unexpected upstream lookup")
        return process(headers,json.dumps(body).encode(),environ=env,analyze=analyze or forbidden)
    def test_disabled_and_short_token(self):
        for env in ({},{**ENV,"PARCEL_OVERLAY_SERVICE_ENABLED":"false"},{**ENV,"PARCEL_OVERLAY_SERVICE_TOKEN":"short"}):
            self.assertEqual(self.call(env=env)[0],503)
    def test_reject_unauthorized(self):
        self.assertEqual(self.call(headers={**HEAD,"Authorization":"Bearer wrong"})[0],401)
    def test_reject_private_until_explicit_pilot(self):
        self.assertEqual(self.call(body={"parcelReference":"03019A00700042","municipalityCode":"03019"})[0],403)
    def test_reject_extra_fields_and_invalid_refs(self):
        self.assertEqual(self.call(body={**SAMPLE,"url":"https://example.invalid"})[0],400)
        self.assertEqual(self.call(body={**SAMPLE,"parcelReference":"invalid"})[0],400)
        self.assertEqual(self.call(headers={**HEAD,"Content-Type":"text/plain"})[0],415)
    def test_success_and_upstream_failure(self):
        calls=[]
        def analyze(ref,ine):
            calls.append((ref,ine))
            return {"status":"complete_map_coverage","activationAllowed":False}
        self.assertEqual(self.call(analyze=analyze)[0],200)
        self.assertEqual(calls,[(SAMPLE["parcelReference"],SAMPLE["municipalityCode"])])
        self.assertEqual(self.call(analyze=lambda *_:{"status":"unverified"})[0],502)
    def test_busy_rejected(self):
        self.assertTrue(slot.acquire(blocking=False))
        try:self.assertEqual(self.call()[0],429)
        finally:slot.release()
if __name__=="__main__":unittest.main()
