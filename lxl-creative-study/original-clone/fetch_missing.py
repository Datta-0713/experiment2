import urllib.request, urllib.parse, os, ssl
ctx=ssl.create_default_context()
urls=[
 "https://cdn.prod.website-files.com/69e88d0efafb70caf79fbd65/6a6a080bf4ebee09cf462f56_Group%20Shot%20Edited%20(1).avif",
 "https://cdn.prod.website-files.com/69e88d0efafb70caf79fbd65/6a6a080bf4ebee09cf462f56_Group%20Shot%20Edited%20(1)-p-500.avif",
 "https://cdn.prod.website-files.com/69e88d0efafb70caf79fbd65/6a6a080bf4ebee09cf462f56_Group%20Shot%20Edited%20(1)-p-800.avif",
 "https://cdn.prod.website-files.com/69e88d0efafb70caf79fbd65/6a6a080bf4ebee09cf462f56_Group%20Shot%20Edited%20(1)-p-1080.avif",
 "https://cdn.prod.website-files.com/69e88d0efafb70caf79fbd65/6a2057c543589d319e1a7cb1_BAKEOFF%20(1).avif",
]
base=os.path.dirname(__file__)
for u in urls:
    p=urllib.parse.urlparse(u)
    dest=os.path.join(base,"assets",p.netloc,urllib.parse.unquote(p.path).lstrip("/"))
    try:
        req=urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0","Referer":"https://www.lxlcreative.co.uk/"})
        data=urllib.request.urlopen(req,timeout=40,context=ctx).read()
        os.makedirs(os.path.dirname(dest),exist_ok=True)
        open(dest,"wb").write(data)
        print("ok",len(data),os.path.basename(dest))
    except Exception as e:
        print("fail",e,u)
