"""1) fetch missing finsweet chunks (short timeouts)
2) replace assets junction with real copies so all /assets paths resolve
3) remove finsweet attributes.js script tag if chunks still missing (it stalls reveal)
"""
import urllib.request, ssl, os, re, shutil
ctx=ssl.create_default_context()
base=os.path.dirname(__file__)
attr=os.path.join(base,"assets","cdn.jsdelivr.net","npm","@finsweet","attributes@2","attributes.js")
txt=open(attr,encoding="utf-8",errors="ignore").read() if os.path.exists(attr) else ""
chunks=sorted(set(re.findall(r"(chunk-[A-Z0-9]+\.js)", txt)))
print("chunks needed:", chunks, flush=True)
missing=[]
for c in chunks:
    dest=os.path.join(base,"assets","cdn.jsdelivr.net","npm","@finsweet","attributes@2","dist",c)
    if os.path.exists(dest) and os.path.getsize(dest)>0:
        continue
    url=f"https://cdn.jsdelivr.net/npm/@finsweet/attributes@2/dist/{c}"
    try:
        data=urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"}),timeout=12,context=ctx).read()
        os.makedirs(os.path.dirname(dest),exist_ok=True); open(dest,"wb").write(data)
        print("got",c,len(data),flush=True)
    except Exception as e:
        print("fail",c,e,flush=True); missing.append(c)
# 2) junction -> real dir
site=os.path.join(base,"site"); link=os.path.join(site,"assets"); src=os.path.join(base,"assets")
if os.path.islink(link) or (os.path.exists(link) and not os.path.isdir(link)):
    os.remove(link)
if os.path.exists(link) and os.path.isdir(link):
    # junction: rmdir removes link only
    try: os.rmdir(link)
    except Exception as e: print("rmdir junction:", e)
if not os.path.exists(link):
    # copy (339 files ~33MB, fine)
    shutil.copytree(src, link)
    print("copied assets into site/assets", flush=True)
# check a nested chunk resolves
print("junction now real dir:", os.path.isdir(link) and not os.path.islink(link))
for c in chunks:
    p=os.path.join(link,"cdn.jsdelivr.net","npm","@finsweet","attributes@2","dist",c)
    print(c, os.path.exists(p))
