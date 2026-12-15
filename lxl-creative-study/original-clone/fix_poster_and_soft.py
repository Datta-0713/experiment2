import urllib.request, ssl, os, re
ctx=ssl.create_default_context()
base=os.path.dirname(__file__)
# 1) replacement poster image from picsum (stable, no key)
dest=os.path.join(base,"assets","cdn.prod.website-files.com","69ef155883341bfdcff936e5","69f47e4e2b3c0c7188f13479_showreel_thumb.avif")
try:
    req=urllib.request.Request("https://picsum.photos/seed/showreel/1280/720",headers={"User-Agent":"Mozilla/5.0"})
    data=urllib.request.urlopen(req,timeout=40,context=ctx).read()
    os.makedirs(os.path.dirname(dest),exist_ok=True)
    open(dest,"wb").write(data)
    print("poster replacement ok", len(data), "bytes ->", os.path.basename(dest))
except Exception as e:
    print("poster fetch fail", e)
# 2) rewrite site pages: map that poster url to local; strip odyn bundle script+css (analytics/protection, can blank page offline)
SITE=os.path.join(base,"site")
poster_old="https://cdn.prod.website-files.com/69ef155883341bfdcff936e5/69f47e4e2b3c0c7188f13479_showreel_thumb.avif"
poster_new="/assets/cdn.prod.website-files.com/69ef155883341bfdcff936e5/69f47e4e2b3c0c7188f13479_showreel_thumb.avif"
changed=0
for fn in os.listdir(SITE):
    if not fn.endswith(".html"): continue
    p=os.path.join(SITE,fn)
    h=open(p,encoding="utf-8",errors="ignore").read()
    orig=h
    h=h.replace(poster_old, poster_new)
    # remove odyn script tags and css link
    h=re.sub(r'<script[^>]+src="[^"]*odyn[^"]*"[^>]*>\s*</script>', '', h, flags=re.I)
    h=re.sub(r'<link[^>]+href="[^"]*odyn[^"]*"[^>]*>', '', h, flags=re.I)
    if h!=orig:
        open(p,"w",encoding="utf-8").write(h); changed+=1
print("pages updated", changed)
