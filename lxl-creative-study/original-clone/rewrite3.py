import os, re, urllib.parse
BASE=os.path.dirname(__file__)
PAGES=os.path.join(BASE,"pages"); ASSETS=os.path.join(BASE,"assets"); SITE=os.path.join(BASE,"site")
mapping={}
for root,_,files in os.walk(ASSETS):
    for f in files:
        full=os.path.join(root,f)
        rel=os.path.relpath(full, ASSETS).replace("\\","/")
        parts=rel.split("/"); host=parts[0]; rest="/".join(parts[1:])
        loc="/assets/"+rel
        for variant in {rest, urllib.parse.quote(rest), urllib.parse.quote(rest, safe="()")}:
            mapping[f"https://{host}/{variant}"]=loc
# also generic: find any https CDN url in pages and map by unquoted basename path if file exists
def resolve(url):
    p=urllib.parse.urlparse(url)
    cand=os.path.join(ASSETS,p.netloc,urllib.parse.unquote(p.path).lstrip("/"))
    if os.path.exists(cand):
        return "/assets/"+os.path.relpath(cand,ASSETS).replace("\\","/")
    return None
n=0; repl=0
for fn in os.listdir(PAGES):
    if not fn.endswith(".html"): continue
    html=open(os.path.join(PAGES,fn),encoding="utf-8",errors="ignore").read()
    out=html
    for orig,loc in mapping.items():
        if orig in out: repl+=out.count(orig); out=out.replace(orig,loc)
    def sub(m):
        u=m.group(0); loc=resolve(u)
        return loc if loc else u
    out=re.sub(r"https://[^\s\"'<>]+", sub, out)
    open(os.path.join(SITE,fn),"w",encoding="utf-8").write(out)
    n+=1
print("pages",n,"total replacements",repl)
h=open(os.path.join(SITE,"home.html"),encoding="utf-8",errors="ignore").read()
left=set(re.findall(r"https://cdn\.prod[^\s\"'<>]+",h))
print("remaining distinct cdn urls in home:", len(left)); print(list(left)[:8])
print("local refs:", len(re.findall(r"/assets/",h)))
# CSS files also need url() rewriting for fonts
for root,_,files in os.walk(ASSETS):
    for f in files:
        if f.endswith(".css"):
            path=os.path.join(root,f)
            # css kept as downloaded under assets/; serve-time rewrite not possible in-place safely (would break fresh download)
            # Instead create rewritten copies under site/cssfix with same relative path
            txt=open(path,encoding="utf-8",errors="ignore").read()
            def csub(m):
                u=m.group(1).strip("\"'")
                if u.startswith("//"): u="https:"+u
                loc=resolve(u) if u.startswith("http") else None
                return f"url({loc})" if loc else m.group(0)
            ntxt=re.sub(r"url\(([^)]+)\)", csub, txt)
            if ntxt!=txt:
                rel=os.path.relpath(path, ASSETS)
                dest=os.path.join(SITE,"cssfix",rel); os.makedirs(os.path.dirname(dest),exist_ok=True)
                open(dest,"w",encoding="utf-8").write(ntxt)
                # point pages at cssfix version
                print("css rewritten:", rel)
print("done")
