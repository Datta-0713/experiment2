import os, re
SITE=r"D:\7\lxl-creative-study\original-clone\site"
old="https://d3e54v103j8qbb.cloudfront.net/js/jquery-3.5.1.min.dc5e7f18c8.js?site=69e88d0efafb70caf79fbd65"
new="/assets/d3e54v103j8qbb.cloudfront.net/js/jquery-3.5.1.min.dc5e7f18c8.js_site_69e88d0efafb70caf79fbd65"
n=0
for fn in os.listdir(SITE):
    if fn.endswith(".html"):
        p=os.path.join(SITE,fn); h=open(p,encoding="utf-8",errors="ignore").read()
        if old in h:
            open(p,"w",encoding="utf-8").write(h.replace(old,new)); n+=1
print("pages fixed", n)
