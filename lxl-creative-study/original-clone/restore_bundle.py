import os, re
SITE=r"D:\7\lxl-creative-study\original-clone\site"
tag='<script src="/assets/cdn.odyn.dev/auto/shdd/bundle.js"></script>'
css='<link href="/assets/cdn.odyn.dev/staging/shdd/bundle.css" rel="stylesheet" type="text/css">'
n=0
for fn in os.listdir(SITE):
    if not fn.endswith(".html"): continue
    p=os.path.join(SITE,fn); h=open(p,encoding="utf-8",errors="ignore").read()
    if "bundle.js" not in h:
        if "</body>" in h:
            h=h.replace("</body>", tag+"\n</body>")
        else:
            h+=tag
        n+=1
    # also ensure bundle.css linked (it styles the veil/draw-line etc.)
    if "bundle.css" not in h and "</head>" in h:
        h=h.replace("</head>", css+"\n</head>")
    open(p,"w",encoding="utf-8").write(h)
print("pages with bundle restored:", n)
print("css exists:", os.path.exists(os.path.join(SITE,"assets","cdn.odyn.dev","staging","shdd","bundle.css")))
