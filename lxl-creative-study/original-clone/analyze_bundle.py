import re, os
p=r"D:\7\lxl-creative-study\original-clone\site\assets\cdn.odyn.dev\auto\shdd\bundle.js"
t=open(p,encoding="utf-8",errors="ignore").read()
print("bundle bytes:", len(t))
print("sourceMappingURL:", re.findall(r"sourceMappingURL=(\S+)", t))
# save a readable copy: insert newlines after ; and { }
pretty=t.replace(";",";\n").replace("{","{\n").replace("}","}\n")
open(r"D:\7\lxl-creative-study\original-clone\bundle.pretty.js","w",encoding="utf-8").write(pretty)
print("pretty lines:", pretty.count("\n"))
# identifiers / API usage inventory
keys=["barba","Barba","Lenis","lenis","gsap.","ScrollTrigger","Draggable","Inertia","DrawSVG","SplitText","Flip","Observer","CustomEase","ScrollTo","registerPlugin",
"data-draw-line","data-hover","matchMedia","prefers-reduced","querySelectorAll","addEventListener","fetch(","hls","Hls","video","copy","clipboard","filter","drag","sound","audio",
"cursor","menu","dropdown","testimonial","slider","marquee","counter","SplitType","data-"]
for k in keys:
    c=t.count(k)
    if c: print(f"{k}: {c}")
# fetch/json endpoints referenced
urls=sorted(set(re.findall(r"https://[^\s\"'`]+", t)))
print("--- absolute urls in bundle:", len(urls))
for u in urls[:25]: print(" ", u[:160])
# property names like .init / function names
fns=re.findall(r"function\s+([A-Za-z_$][\w$]*)", t)
print("named functions:", len(fns), fns[:40])
