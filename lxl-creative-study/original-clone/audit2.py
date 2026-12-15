import os,re,collections
from urllib.parse import urlparse
SITE=r"D:\7\lxl-creative-study\original-clone\site"
rem=collections.Counter(); ex={}
for fn in os.listdir(SITE):
    if fn.endswith('.html'):
        h=open(os.path.join(SITE,fn),encoding='utf-8',errors='ignore').read()
        for u in re.findall(r'(?:src|href)="(https?://[^"]+)"',h):
            n=urlparse(u).netloc; rem[n]+=1; ex.setdefault(n,[]).append((fn,u[:150]))
print('remote:',sum(rem.values()))
for k,v in rem.most_common():
    print(k,v)
    for fn,u in ex[k][:2]: print(' ',fn,u)
# css url() remote check in local css files
for root,dirs,files in os.walk(os.path.join(SITE,'assets')):
    for f in files:
        if f.endswith('.css'):
            t=open(os.path.join(root,f),encoding='utf-8',errors='ignore').read()
            urls=sorted(set(re.findall(r'url\((https?://[^)]+)\)',t)))
            if urls: print('CSS remote',f,urls[:3])
print('done')
