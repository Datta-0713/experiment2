import re, os, urllib.parse
h=open(r"D:\7\lxl-creative-study\original-clone\site\home.html",encoding="utf-8",errors="ignore").read()
srcs=re.findall(r'<script[^>]+src="([^"]+)"', h)
print("script tags:", len(srcs))
for s in srcs:
    if s.startswith("http"):
        p=urllib.parse.urlparse(s)
        local=os.path.join(r"D:\7\lxl-creative-study\original-clone\site\assets", p.netloc, urllib.parse.unquote(p.path).lstrip("/"))
        print("REMOTE", s, "local exists:", os.path.exists(local))
    else:
        local=os.path.join(r"D:\7\lxl-creative-study\original-clone\site", s.lstrip("/"))
        print("LOCAL", s, os.path.exists(local), os.path.getsize(local) if os.path.exists(local) else "")
# check the barba.js file: does it contain custom init or is it just lib?
for cand in [r"D:\7\lxl-creative-study\original-clone\site\assets\cdn.jsdelivr.net\npm\@barba\core@2.10.3\dist\barba.umd.min.js"]:
    if os.path.exists(cand):
        t=open(cand,encoding="utf-8",errors="ignore").read()
        print("barba file size", len(t), "has hero_home:", "hero_home" in t)
# search all local js for hero_home / veil / transition init
import glob
for p in glob.glob(r"D:\7\lxl-creative-study\original-clone\site\assets\**\*.js", recursive=True):
    try: t=open(p,encoding="utf-8",errors="ignore").read()
    except: continue
    hits=[k for k in ["hero_home","page-transition","transition-cover","barba.init","Lenis("] if k in t]
    if hits: print(os.path.basename(p), hits)
