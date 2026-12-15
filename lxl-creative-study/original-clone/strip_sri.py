import os, re
SITE=os.path.join(os.path.dirname(__file__),"site")
n=0; tot=0
for fn in os.listdir(SITE):
    if not fn.endswith(".html"): continue
    p=os.path.join(SITE,fn)
    h=open(p,encoding="utf-8",errors="ignore").read()
    c=len(re.findall(r'\s integrity="[^"]*"', h)); tot+=c
    h2=re.sub(r'\s integrity="[^"]*"', '', h)
    if h2!=h: open(p,"w",encoding="utf-8").write(h2); n+=1
print("pages",n,"integrity attrs removed",tot)
