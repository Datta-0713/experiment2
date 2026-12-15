import urllib.request, ssl, os, re
ctx=ssl.create_default_context()
base=os.path.dirname(__file__)
attr=os.path.join(base,"assets","cdn.jsdelivr.net","npm","@finsweet","attributes@2","attributes.js")
print("exists", os.path.exists(attr))
if os.path.exists(attr):
    txt=open(attr,encoding="utf-8",errors="ignore").read()
    chunks=sorted(set(re.findall(r'(chunk-[A-Z0-9]+\.js)', txt)))
    print("chunks in attributes.js:", chunks)
    for c in chunks:
        dest=os.path.join(base,"assets","cdn.jsdelivr.net","npm","@finsweet","attributes@2","dist",c)
        url=f"https://cdn.jsdelivr.net/npm/@finsweet/attributes@2/dist/{c}"
        try:
            data=urllib.request.urlopen(urllib.request.Request(url,headers={"User-Agent":"Mozilla/5.0"}),timeout=30,context=ctx).read()
            os.makedirs(os.path.dirname(dest),exist_ok=True); open(dest,"wb").write(data)
            print("ok",c,len(data))
            # nested imports
            for nc in sorted(set(re.findall(r'(chunk-[A-Z0-9]+\.js)', data.decode("utf-8","ignore")))):
                if nc not in chunks:
                    print(" nested:",nc)
        except Exception as e: print("fail",c,e)
# also scan downloaded js for relative imports
import glob
for p in glob.glob(base+"/assets/**/*.js", recursive=True)[:200]:
    try: t=open(p,encoding="utf-8",errors="ignore").read()
    except: continue
    for m in re.findall(r'import\([^)]*["\'](\./[^"\']+)["\']', t)[:3]:
        print("relimport", os.path.basename(p), m)
