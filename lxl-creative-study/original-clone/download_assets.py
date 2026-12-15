import os, re, urllib.request, urllib.parse, ssl, concurrent.futures
BASE=os.path.dirname(__file__)
PAGES=os.path.join(BASE,"pages"); ASSETS=os.path.join(BASE,"assets")
ctx=ssl.create_default_context()
def get(url):
    req=urllib.request.Request(url, headers={"User-Agent":"Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=40, context=ctx) as r:
        return r.read()
def localpath(url):
    p=urllib.parse.urlparse(url)
    host=p.netloc.replace(":","_")
    path=urllib.parse.unquote(p.path)
    rel=os.path.join(ASSETS, host, path.lstrip("/"))
    if p.query: rel=rel+"?"+p.query.replace("/","_").replace("\\","_")
    return rel
urls=set()
for fn in os.listdir(PAGES):
    if fn.endswith(".html"):
        html=open(os.path.join(PAGES,fn),encoding="utf-8",errors="ignore").read()
        for m in re.findall(r'(https://[^"\'\s<>\)]+|//[^"\'\s<>\)]+)', html):
            if m.startswith("//"): m="https:"+m
            m=m.rstrip('",')
            if any(x in m for x in [".avif",".jpg",".jpeg",".png",".webp",".mp4",".webm",".woff2",".woff",".ttf",".css",".js",".svg",".json"]):
                urls.add(m.split('"')[0].split("'")[0])
# also CSS url()s will be handled after css download; add known main css/js srcs from html already covered
print("assets found", len(urls))
def dl(u):
    lp=localpath(u)
    if os.path.exists(lp) and os.path.getsize(lp)>0: return (u,"cached")
    try:
        data=get(u); os.makedirs(os.path.dirname(lp),exist_ok=True)
        open(lp,"wb").write(data); return (u,f"ok {len(data)}")
    except Exception as e: return (u,f"FAIL {e}")
ok=0; fail=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
    for u,st in ex.map(dl, sorted(urls)):
        if st.startswith("ok") or st=="cached": ok+=1
        else: fail.append((u,st))
print("downloaded", ok, "failed", len(fail))
for u,s in fail[:20]: print(" ",s,u)
# now fetch css-internal urls (fonts etc referenced inside css files)
css_urls=set()
for root,_,files in os.walk(ASSETS):
    for f in files:
        if f.endswith(".css"):
            txt=open(os.path.join(root,f),encoding="utf-8",errors="ignore").read()
            for m in re.findall(r'url\((https?://[^\)]+|//[^\)]+)\)', txt):
                if m.startswith("//"): m="https:"+m
                css_urls.add(m.strip('"\''))
print("css-internal urls", len(css_urls))
ok2=0
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
    for u,st in ex.map(dl, sorted(css_urls)):
        if st.startswith("ok") or st=="cached": ok2+=1
print("css assets downloaded", ok2)
