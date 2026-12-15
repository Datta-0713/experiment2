import os,re,urllib.request,urllib.parse,ssl,html
SITE=r"D:\7\lxl-creative-study\original-clone\site"
ctx=ssl.create_default_context()
fails=[]; ok=0; seen=set()
for fn in os.listdir(SITE):
    if not fn.endswith('.html'): continue
    p=os.path.join(SITE,fn); h=open(p,encoding='utf-8',errors='ignore').read()
    urls=sorted(set(re.findall(r'https://cdn\.prod\.website-files\.com/[^\s"\'<>]+',h)))
    changed=False
    for u in urls:
        u2=html.unescape(u)
        parsed=urllib.parse.urlparse(u2)
        local_rel=urllib.parse.unquote(parsed.path).lstrip('/')
        local_path=os.path.join(SITE,'assets',parsed.netloc,local_rel)
        if not os.path.exists(local_path):
            if u2 in seen: continue
            seen.add(u2)
            try:
                req=urllib.request.Request(u2,headers={'User-Agent':'Mozilla/5.0'})
                data=urllib.request.urlopen(req,timeout=40,context=ctx).read()
                os.makedirs(os.path.dirname(local_path),exist_ok=True)
                open(local_path,'wb').write(data); ok+=1; print('DL',len(data),local_rel)
            except Exception as e:
                fails.append((u2,str(e))); print('FAIL',u2,e)
        # rewrite to encoded local URL
        local_url='/assets/'+parsed.netloc+'/'+urllib.parse.quote(local_rel)
        if u in h:
            h=h.replace(u,local_url); changed=True
    if changed:
        open(p,'w',encoding='utf-8').write(h)
print('downloaded new:',ok,'fails:',len(fails))
for u,e in fails: print(u,e)
