t=open(r"D:\7\lxl-creative-study\original-clone\bundle.pretty.js",encoding="utf-8").read()
for key in ["clipboard","Draggable.create","data-filter","loadSource","Hls(","inertia","testimonial","data-draw-line"]:
    i=t.find(key)
    print(f"=== {key} @{i}")
    if i>0:
        print(t[max(0,i-600):i+1000].replace("\n"," ")[:1500])
    print()
