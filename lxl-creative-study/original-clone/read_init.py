import re
h=open(r"D:\7\lxl-creative-study\original-clone\site\home.html",encoding="utf-8",errors="ignore").read()
# find tail scripts (custom init usually before </body>)
tail=h[h.rfind("</footer>"):] if "</footer>" in h else h[-30000:]
scripts=re.findall(r"<script(?![^>]*src=)[^>]*>(.*?)</script>", tail, re.S)
print("inline scripts in tail:", len(scripts))
for i,s in enumerate(scripts):
    s2=s.strip()
    if len(s2)<20: continue
    print(f"--- SCRIPT {i} len={len(s2)} ---")
    print(s2[:3500])
    print()
# also any barba/gsap init references
for kw in ["barba","gsap","Lenis","DrawSVG","Draggable","ScrollTrigger","hls","video","veil","transition","preload"]:
    print(kw, len(re.findall(kw,h)))
