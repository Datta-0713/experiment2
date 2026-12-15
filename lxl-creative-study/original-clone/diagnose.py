import os, re
h=open("site/home.html",encoding="utf-8",errors="ignore").read()
print("len",len(h))
for pat in ["preload","loader","overlay","shdd","odyn","opacity:0","visibility:hidden","display:none","data-wf"]:
    idxs=[m.start() for m in re.finditer(pat,h,re.I)][:4]
    print(pat, "count", len(re.findall(pat,h,re.I)), "samples", idxs)
# body start
m=re.search(r"<body[^>]*>(.{0,1500})",h,re.S)
print("BODY START:", (m.group(1)[:1200] if m else "??"))
# inline styles/scripts in head
heads=re.findall(r"<style[^>]*>(.*?)</style>",h,re.S)
print("inline style blocks:", len(heads))
for s in heads[:3]: print("STYLE:", s[:600].replace("\n"," ")[:600])
scripts=re.findall(r"<script(?![^>]*src=)[^>]*>(.*?)</script>",h,re.S)
print("inline scripts:", len(scripts))
for s in scripts[:6]: print("SCRIPT:", s[:400].replace("\n"," ")[:400])
# check css links local paths exist?
site="site"
for href in re.findall(r'<link[^>]+href="([^"]+)"',h):
    if href.startswith("/assets"):
        p=os.path.join(site, href.lstrip("/"))
        print("CSS/asset link", href, os.path.exists(p))
