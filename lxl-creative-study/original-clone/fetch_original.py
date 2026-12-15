import os, re, urllib.request, urllib.parse, json, ssl
BASE="https://www.lxlcreative.co.uk"
OUT=os.path.join(os.path.dirname(__file__),"pages")
os.makedirs(OUT, exist_ok=True)
ctx=ssl.create_default_context()
def get(url):
    req=urllib.request.Request(url, headers={"User-Agent":"Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30, context=ctx) as r:
        return r.read().decode("utf-8", "ignore")
def slug(path):
    return path.strip("/").replace("/","__") or "home"
routes=["/","/work","/services","/lxl-studios","/about","/contact","/privacy",
"/service/key-art","/service/social-campaigns","/service/unit","/service/epk","/service/editorial","/service/activations","/service/events","/service/shoot-production","/service/creative-direction"]
# discover work projects from work page
try:
    work=get(BASE+"/work")
    projects=sorted(set(re.findall(r'href="(/work/[a-z0-9\-]+)"', work)))
    print("projects discovered", len(projects), projects)
    routes+=projects
    # discover service links from services/home
    for src in [work, get(BASE+"/services"), get(BASE+"/")]:
        for s in sorted(set(re.findall(r'href="(/service/[a-z0-9\-]+)"', src))):
            if s not in routes: routes.append(s)
except Exception as e:
    print("discover err", e)
print("routes", routes)
manifest=[]
for rt in routes:
    try:
        html=get(BASE+rt)
        name=slug(rt)+".html"
        with open(os.path.join(OUT,name),"w",encoding="utf-8") as f: f.write(html)
        manifest.append({"route":rt,"file":name,"bytes":len(html)})
        print("OK", rt, len(html))
    except Exception as e:
        print("FAIL", rt, e)
with open(os.path.join(OUT,"_manifest.json"),"w",encoding="utf-8") as f: json.dump(manifest,f,indent=2)
print("done", len(manifest))
