import os, re, json, html as H
SITE=r"D:\7\lxl-creative-study\original-clone\site"
out={}
for fn in sorted(os.listdir(SITE)):
    if not fn.endswith(".html"): continue
    h=open(os.path.join(SITE,fn),encoding="utf-8",errors="ignore").read()
    title=re.search(r"<title>(.*?)</title>",h)
    sections=re.findall(r'<section[^>]*(?:class="([^"]*)")?', h)
    heads=re.findall(r"<h[12][^>]*>(.*?)</h[12]>", h, re.S)
    heads=[re.sub(r"<[^>]+>"," ",x) for x in heads]
    heads=[re.sub(r"\s+"," ",H.unescape(x)).strip()[:90] for x in heads if re.sub(r"\s+"," ",H.unescape(re.sub(r"<[^>]+>"," ",x))).strip()]
    imgs=len(re.findall(r"<img",h)); vids=len(re.findall(r"<video",h))
    data_hooks=sorted(set(re.findall(r"(data-[a-z\-]+)", h)))
    out[fn]={"title":title.group(1) if title else "?","sections":len(sections),"imgs":imgs,"videos":vids,"h1h2":heads[:6],"hooks":data_hooks}
    print(fn, "|", out[fn]["title"], "| sections",len(sections),"imgs",imgs,"vids",vids)
    print("   heads:", heads[:4])
json.dump(out, open(r"D:\7\lxl-creative-study\original-clone\structure.json","w",encoding="utf-8"), indent=1, ensure_ascii=False)
print("---- hook counts across pages ----")
from collections import Counter
c=Counter()
for v in out.values(): c.update(v["hooks"])
for k,n in c.most_common(40): print(k,n)
