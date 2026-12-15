import os, re, urllib.parse
BASE=os.path.dirname(__file__)
PAGES=os.path.join(BASE,"pages"); ASSETS=os.path.join(BASE,"assets"); SITE=os.path.join(BASE,"site")
os.makedirs(SITE, exist_ok=True)
def local_rel(url):
    p=urllib.parse.urlparse(url)
    host=p.netloc.replace(":","_")
    path=urllib.parse.unquote(p.path).lstrip("/")
    rel=os.path.join("assets", host, path)
    if p.query: rel=rel+"_site_"+p.query.split("=")[-1]
    return rel.replace("\\","/")
replacements={}
for root,_,files in os.walk(ASSETS):
    for f in files:
        full=os.path.join(root,f)
        rel=os.path.relpath(full, ASSETS).replace("\\","/")
        # reconstruct original url
        parts=rel.split("/")
        host=parts[0]; rest="/".join(parts[1:])
        orig=f"https://{host}/{urllib.parse.quote(rest)}"
        replacements[orig]="/"+rel
        # also unquoted variant
        replacements[f"https://{host}/{rest}"]="/"+rel
count=0
for fn in os.listdir(PAGES):
    if not fn.endswith(".html"): continue
    html=open(os.path.join(PAGES,fn),encoding="utf-8",errors="ignore").read()
    out=html
    for orig,loc in replacements.items():
        if orig in out: out=out.replace(orig, loc)
    # jquery query-script special case
    out=re.sub(r'https://d3e54v103j8qbb\.cloudfront\.net/js/jquery[^"\' ]*', '/assets/d3e54v103j8qbb.cloudfront.net/js/jquery-3.5.1.min.dc5e7f18c8.js_site_69e88d0efafb70caf79fbd65', out)
    # internal absolute links /work/steal -> relative page files handled by server routing below; keep as-is for python server dir structure
    name=fn
    with open(os.path.join(SITE,name),"w",encoding="utf-8") as f: f.write(out)
    count+=1
print("rewritten", count, "pages; mappings", len(replacements))
# link assets into site via junction-like copy note: serve from parent instead.
print("SITE pages in", SITE)
