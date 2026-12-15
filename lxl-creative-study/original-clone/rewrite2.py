import os, re, urllib.parse
BASE=os.path.dirname(__file__)
PAGES=os.path.join(BASE,"pages"); ASSETS=os.path.join(BASE,"assets"); SITE=os.path.join(BASE,"site")
os.makedirs(SITE, exist_ok=True)
# Build URL -> local mapping from actual downloaded files (both encoded and raw forms)
mapping={}
for root,_,files in os.walk(ASSETS):
    for f in files:
        full=os.path.join(root,f)
        rel=os.path.relpath(full, ASSETS).replace("\\","/")
        parts=rel.split("/"); host=parts[0]; rest="/".join(parts[1:])
        for variant in [rest, urllib.parse.quote(rest)]:
            mapping[f"https://{host}/{variant}"]="/assets/"+rel.replace(" ","%20")
        # jquery query file
        if "?site=" in os.path.basename(full) or "_site_" in f:
            pass
jq="/assets/d3e54v103j8qbb.cloudfront.net/js/jquery-3.5.1.min.dc5e7f18c8.js_site_69e88d0efafb70caf79fbd65"
jqmap={"https://d3e54v103j8qbb.cloudfront.net/js/jquery-3.5.1.min.dc5e7f18c8.js?site=69e88d0efafb70caf79fbd65":jq}
mapping.update(jqmap)
# Also map the showreel thumb (403 on CDN) to nothing local -> keep remote (browser may load with referer)
n=0; replaced=0
for fn in os.listdir(PAGES):
    if not fn.endswith(".html"): continue
    html=open(os.path.join(PAGES,fn),encoding="utf-8",errors="ignore").read()
    out=html
    for orig,loc in mapping.items():
        c=out.count(orig)
        if c: replaced+=c; out=out.replace(orig,loc)
    open(os.path.join(SITE,fn),"w",encoding="utf-8").write(out)
    n+=1
print("pages",n,"replacements",replaced,"mappings",len(mapping))
h=open(os.path.join(SITE,"home.html"),encoding="utf-8",errors="ignore").read()
print("remaining cdn refs in home:", len(re.findall(r"cdn\.prod\.website-files\.com",h)))
print("local refs in home:", len(re.findall(r"/assets/cdn\.prod",h)))
left=set(re.findall(r"https://cdn\.prod[^\s\"'<>]+",h))
print("sample remaining:", list(left)[:6])
