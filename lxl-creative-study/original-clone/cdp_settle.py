import subprocess, time, os, json, urllib.request, base64, urllib.parse
CHROME=r"C:\Program Files\Google\Chrome\Application\chrome.exe"
UDD=r"C:\Users\DELL\AppData\Local\Temp\opencode\chrome-cdp3"
os.makedirs(UDD, exist_ok=True)
proc=subprocess.Popen([CHROME,"--headless=new","--disable-gpu","--no-sandbox",f"--user-data-dir={UDD}","--remote-debugging-port=9335","--window-size=1440,900","about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
def ready():
    try: return bool(json.load(urllib.request.urlopen("http://127.0.0.1:9335/json",timeout=5)))
    except Exception: time.sleep(0.7); return False
for _ in range(20):
    if ready(): break
import websocket as W
def settle(url,out):
    req=urllib.request.Request(f"http://127.0.0.1:9335/json/new?{urllib.parse.quote(url,safe='')}", method="PUT")
    page=json.load(urllib.request.urlopen(req,timeout=10))
    ws=W.create_connection(page["webSocketDebuggerUrl"], timeout=30)
    mid=[0]
    def cmd(m,p=None):
        mid[0]+=1; i=mid[0]
        ws.send(json.dumps({"id":i,"method":m,"params":p or {}}))
        while True:
            x=json.loads(ws.recv())
            if x.get("id")==i: return x
    cmd("Page.enable"); cmd("Runtime.enable")
    cmd("Emulation.setDeviceMetricsOverride",{"width":1440,"height":900,"deviceScaleFactor":1,"mobile":False})
    time.sleep(14)
    # nudge every animated element to final state: dispatch load + scroll down/up
    cmd("Runtime.evaluate",{"expression":"window.scrollTo(0,600)"})
    time.sleep(2)
    cmd("Runtime.evaluate",{"expression":"window.scrollTo(0,0)"})
    time.sleep(4)
    r=cmd("Page.captureScreenshot",{"format":"png"})
    d=r.get("result",{}).get("data","")
    if d: open(out,"wb").write(base64.b64decode(d)); print("saved",out,len(d))
    try: urllib.request.urlopen(f"http://127.0.0.1:9335/json/close/{page['id']}",timeout=5)
    except Exception: pass
    ws.close()
settle("https://www.lxlcreative.co.uk/", r"D:\7\lxl-creative-study\original-clone\settle-live.png")
settle("http://localhost:8917/", r"D:\7\lxl-creative-study\original-clone\settle-clone.png")
proc.terminate(); print("done")
