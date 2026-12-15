import os, re
SITE=r"D:\7\lxl-creative-study\original-clone\site"
total=0; pages=0
for fn in os.listdir(SITE):
    if not fn.endswith(".html"): continue
    p=os.path.join(SITE,fn)
    h=open(p,encoding="utf-8",errors="ignore").read()
    n=len(re.findall(r'integrity="[^"]*"', h))
    if n:
        h=re.sub(r'\s*integrity="[^"]*"', '', h)
        h=re.sub(r'\s*crossorigin="anonymous"', '', h)
        open(p,"w",encoding="utf-8").write(h)
        total+=n; pages+=1
print("pages changed", pages, "attrs removed", total)
h=open(os.path.join(SITE,"home.html"),encoding="utf-8",errors="ignore").read()
print("integrity left in home:", h.count("integrity="))
