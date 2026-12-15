import os, re, urllib.parse
SITE=os.path.join(os.path.dirname(__file__),"site")
def enc(m):
    url=m.group(0)
    # percent-encode spaces and & in local asset urls only
    if url.startswith("/assets/") or url.startswith("/cssfix/"):
        return url.replace(" ","%20").replace("&","%26")
    return url
n=0
for fn in os.listdir(SITE):
    if not fn.endswith(".html"): continue
    p=os.path.join(SITE,fn)
    h=open(p,encoding="utf-8",errors="ignore").read()
    h2=re.sub(r'[^"\'<>\s]+', enc, h)
    if h2!=h:
        open(p,"w",encoding="utf-8").write(h2); n+=1
print("pages url-fixed:", n)
# verify one encoded url serves
import urllib.request
u="http://localhost:8917/assets/cdn.prod.website-files.com/69ef155883341bfdcff936e5/6a2047a19ccc71274336f6e4_Steal%20Header.avif"
try:
    r=urllib.request.urlopen(u,timeout=10); print("Steal Header encoded:", r.status, r.headers.get_content_type())
except Exception as e: print("Steal Header encoded FAIL", e)
# check server still up and home title
h=urllib.request.urlopen("http://localhost:8917/",timeout=10).read().decode("utf-8","ignore")
print("ol count now:", len(re.findall(r"<ol[ >]",h)))
print("title:", re.search(r"<title>(.*?)</title>",h).group(1) if re.search(r"<title>(.*?)</title>",h) else "?")
