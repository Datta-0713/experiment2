import re, os, urllib.parse
h=open("site/home.html",encoding="utf-8",errors="ignore").read()
m=re.findall(r"https://cdn\.prod[^\s\"'<>]+",h)[:6]
print("html urls:", m)
base="assets/cdn.prod.website-files.com"
print("dirs:", os.listdir(base)[:5])
for d in os.listdir(base)[:2]:
    print(d, os.listdir(os.path.join(base,d))[:3])
# check one url path exists
if m:
    p=urllib.parse.urlparse(m[0])
    cand=os.path.join("assets", p.netloc, urllib.parse.unquote(p.path).lstrip("/"))
    print("candidate:", cand, os.path.exists(cand))
