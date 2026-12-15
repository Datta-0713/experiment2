t=open(r"D:\7\lxl-creative-study\original-clone\bundle.pretty.js",encoding="utf-8",errors="ignore").read()
import re
for key in ["function vt","function Ot","function Ht","function gt","function Ge","function kt","function Ce","function Bt","function St","function bt","function Pt","function Ft","function zt"]:
    i=t.find(key)
    print("===",key,"@",i)
    if i>=0:
        seg=t[i:i+1400].replace("\n"," ")
        print(seg[:1400])
    print()
# timeouts & intervals summary
print("setTimeout values:", sorted(set(re.findall(r"setTimeout\([^,]+,(\d+)",t)))[:40])
print("scrub values:", sorted(set(re.findall(r"scrub:([^,}]+)",t)))[:20])
