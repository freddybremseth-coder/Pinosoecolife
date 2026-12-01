"""Internal HTTP adapter for the parcel-overlay engine.
Default disabled; a server-only credential is required even for the fixed public smoke sample.
No arbitrary upstream URLs, cookies, browser access, database writes or raw geometry logs.
"""
import hmac
import json
import os
import re
import sys
import threading
from http.server import BaseHTTPRequestHandler
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from parcel_overlay_report import analyze_reference

# Per-process bound only; distributed admission must be provided by the caller before activation.
slot=threading.BoundedSemaphore(1)
def process(headers,body,*,environ=os.environ,analyze=analyze_reference):
    secret=environ.get("PARCEL_OVERLAY_SERVICE_TOKEN","")
    if environ.get("PARCEL_OVERLAY_SERVICE_ENABLED")!="true" or len(secret)<32:
        return 503,{"error":"service_disabled"}
    supplied=headers.get("Authorization","")
    if not isinstance(supplied,str) or not hmac.compare_digest(supplied.encode("utf-8"),("Bearer "+secret).encode("utf-8")):
        return 401,{"error":"unauthorized"}
    if headers.get("Content-Type","").split(";")[0].strip().lower()!="application/json":
        return 415,{"error":"json_required"}
    if len(body)>1024:
        return 413,{"error":"body_limit"}
    try:
        p=json.loads(body)
    except (ValueError,UnicodeError):
        return 400,{"error":"invalid_json"}
    if not isinstance(p,dict) or set(p)!={"parcelReference","municipalityCode"}:
        return 400,{"error":"invalid_request"}
    ref,ine=p["parcelReference"],p["municipalityCode"]
    if not isinstance(ref,str) or not re.fullmatch(r"(?:\d{5}[A-Z]\d{8}|\d{7}[A-Z]{2}\d{4}[A-Z])",ref) or not isinstance(ine,str) or not re.fullmatch(r"(?:03|12|46)\d{3}",ine):
        return 400,{"error":"invalid_identity"}
    # Public sample only until separate application admission and private pilot review.
    if environ.get("PARCEL_OVERLAY_PRIVATE_PILOT")!="true" and (ref,ine)!=("5724701YJ2752D","46250"):
        return 403,{"error":"public_sample_only"}
    if not slot.acquire(blocking=False):
        return 429,{"error":"busy"}
    try:
        report=analyze(ref,ine)
        if report.get("status") not in ("complete_map_coverage","partial_or_ambiguous_map_coverage"):
            return 502,{"error":"source_unverified"}
        return 200,report
    except Exception:
        return 502,{"error":"analysis_unavailable"}
    finally:
        slot.release()

class handler(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass
    def reply(self,status,data):
        encoded=json.dumps(data,allow_nan=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type","application/json")
        self.send_header("Cache-Control","private, no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Content-Length",str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)
    def do_GET(self):
        self.reply(405,{"error":"post_required"})
    def do_POST(self):
        # Never read an unbounded or chunked body.
        n=self.headers.get("Content-Length","")
        if not n.isdecimal() or len(n)>4 or int(n)>1024 or self.headers.get("Transfer-Encoding"):
            return self.reply(413,{"error":"body_limit"})
        self.reply(*process(self.headers,self.rfile.read(int(n))))
