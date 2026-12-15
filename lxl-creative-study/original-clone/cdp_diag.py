import subprocess, time, os, json, urllib.request, base64, sys, urllib.parse
CHROME=r"C:\Program Files\Google\Chrome\Application\chrome.exe"
UDD=r"C:\Users\DELL\AppData\Local\Temp\opencode\chrome-cdp2"
os.makedirs(UDD, exist_ok=True)
proc=subprocess.Popen([CHROME,"--headless=new","--disable-gpu","--no-sandbox",f"--user-data-dir={UDD}","--remote-debugging-port=9334","--window-size=1440,900","about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
def targets():
    try: return json.load(urllib.request.urlopen("http://127.0.0.1:9334/json",timeout=5))
    except Exception: time.sleep(0.7); return None
for _ in range(20):
    if targets(): break
import websocket as W
def session(url):
    req=urllib.request.Request(f"http://127.0.0.1:9334/json/new?{urllib.parse.quote(url,safe='')}", method="PUT")
    page=json.load(urllib.request.urlopen(req,timeout=10))
    ws=W.create_connection(page["webSocketDebuggerUrl"], timeout=30)
    mid=[0]; events=[]
    def cmd(method, params=None):
        mid[0]+=1; i=mid[0]
        ws.send(json.dumps({"id":i,"method":method,"params":params or {}}))
        while True:
            m=json.loads(ws.recv())
            if m.get("id")==i: return m
            events.append(m)
    cmd("Page.enable"); cmd("Runtime.enable"); cmd("Network.enable")
    cmd("Emulation.setDeviceMetricsOverride",{"width":1440,"height":900,"deviceScaleFactor":1,"mobile":False})
    time.sleep(10)
    js=r"""
    (() => {
      const cs = getComputedStyle(document.documentElement);
      const bs = getComputedStyle(document.body);
      const center = document.elementFromPoint(720,450);
      const failed = performance.getEntriesByType('resource').filter(r=>r.duration===0||r.transferSize===0).map(r=>r.name).slice(0,20);
      const numeric = [...document.querySelectorAll('body *')].filter(e=>e.children.length===0 && /^\d{1,2}$/.test(e.textContent.trim())).slice(0,5).map(e=>({tag:e.tagName,cls:e.className&&e.className.baseVal!==undefined?'svg':String(e.className).slice(0,60),txt:e.textContent.trim(),parent:e.parentElement?e.parentElement.tagName+'.'+String(e.parentElement.className).slice(0,60):''}));
      const sheets=[...document.styleSheets].map(s=>{try{return s.rules.length+' rules: '+s.href}catch(e){return 'ERR '+e.message+' '+(s.href||'inline')}}).slice(0,8);
      return {
        title: document.title,
        htmlBg: cs.backgroundColor, bodyBg: bs.backgroundColor,
        center: center ? (center.tagName+'.'+String(center.className&&center.className.baseVal!==undefined?center.className.baseVal:center.className).slice(0,80)) : null,
        h1: (document.querySelector('h1')||{}).textContent?.trim().slice(0,80),
        h1vis: (()=>{const h=document.querySelector('h1'); if(!h) return null; const s=getComputedStyle(h); return s.opacity+'/'+s.visibility+'/'+s.display})(),
        bodyChildren: document.body.children.length,
        numeric, sheets,
        ols: document.querySelectorAll('ol').length,
        uls: document.querySelectorAll('ul').length,
        failedCount: failed.length, failed: failed.slice(0,8)
      };
    })()
    """
    r=cmd("Runtime.evaluate",{"expression":js,"returnByValue":True})
    print("===",url)
    print(json.dumps(r.get("result",{}).get("result",{}).get("value", r), indent=1)[:4000])
    cmd("Runtime.evaluate",{"expression":"window.scrollTo(0,0)"})
    time.sleep(3)
    out = r"D:\7\lxl-creative-study\original-clone\diag-"+("live" if "lxlcreative" in url and "localhost" not in url else "clone")+".png"
    r2=cmd("Page.captureScreenshot",{"format":"png"})
    data=r2.get("result",{}).get("data","")
    if data: open(out,"wb").write(base64.b64decode(data)); print("saved",out)
    try: urllib.request.urlopen(f"http://127.0.0.1:9334/json/close/{page['id']}",timeout=5)
    except Exception: pass
    ws.close()
session("https://www.lxlcreative.co.uk/")
session("http://localhost:8917/")
proc.terminate()
print("done")
