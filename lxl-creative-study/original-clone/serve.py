import http.server, os, urllib.parse, socketserver
ROOT=os.path.dirname(os.path.abspath(__file__))
SITE=os.path.join(ROOT,"site")
PAGES=os.path.join(ROOT,"pages")
ROUTE2FILE={}
for fn in os.listdir(SITE):
    if fn.endswith(".html"):
        route="/"+fn[:-5].replace("__","/")
        if route=="/home": route="/"
        ROUTE2FILE[route]=os.path.join(SITE,fn)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**k): super().__init__(*a,directory=SITE,**k)
    def translate_path(self, path):
        p=urllib.parse.urlparse(path).path
        p=urllib.parse.unquote(p)
        if p in ROUTE2FILE: return ROUTE2FILE[p]
        if p=="/" : return os.path.join(SITE,"home.html")
        # cssfix override for main stylesheet
        if "lxl-creative.webflow.shared" in p and p.endswith(".css"):
            cand=os.path.join(SITE,"cssfix","cdn.prod.website-files.com","69e88d0efafb70caf79fbd65","css","lxl-creative.webflow.shared.b3cf6bc85.min.css")
            if os.path.exists(cand): return cand
        return super().translate_path(p)
    def log_message(self,*a): pass
class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address=True
    daemon_threads=True
    def handle_error(self, request, client_address):
        pass
if __name__=="__main__":
    import sys
    PORT=int(sys.argv[1]) if len(sys.argv)>1 else 8917
    with Server(("127.0.0.1",PORT),H) as httpd:
        print(f"original-clone serving at http://localhost:{PORT}/ routes:",len(ROUTE2FILE), flush=True)
        httpd.serve_forever()
