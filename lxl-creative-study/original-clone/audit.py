import urllib.request, urllib.error, re, ssl, os
BASE="http://localhost:8917"
def status(u):
    try:
        r=urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"}),timeout=8)
        return r.status, r.headers.get_content_type()
    except urllib.error.HTTPError as e:
        return e.code, ""
    except Exception as e:
        return str(e)[:60], ""
home=urllib.request.urlopen(BASE+"/",timeout=10).read().decode("utf-8","ignore")
print("home len", len(home))
print("has <ol>:", len(re.findall(r"<ol[ >]", home)))
m=re.search(r"<ol.*?</ol>", home, re.S)
if m: print("FIRST OL:", m.group(0)[:500])
refs=set()
for a in re.findall(r'(?:src|href)="([^"]+)"', home):
    if a.startswith("/assets") or a.startswith("/cssfix") or a.startswith("http"):
        refs.add(a.split('"')[0])
fails=[]
for u in sorted(refs):
    full=u if u.startswith("http") else BASE+u
    code,ct=status(full)
    ok = code==200
    if not ok: fails.append((code,u))
    if u.endswith((".css",".js")) or not ok:
        print(code, ct, u)
print("total refs:", len(refs), "failures:", len(fails))
for c,u in fails[:40]: print("FAIL", c, u)
