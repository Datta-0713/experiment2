import subprocess, time, os, json, urllib.request, base64, sys
CHROME=r"C:\Program Files\Google\Chrome\Application\chrome.exe"
UDD=r"C:\Users\DELL\AppData\Local\Temp\opencode\chrome-cdp"
os.makedirs(UDD, exist_ok=True)
# kill leftovers on the port profile
subprocess.run(["powershell","-Command",f"Get-CimInstance Win32_Process -Filter \"Name='chrome.exe'\" | Where-Object {{$_.CommandLine -like '*chrome-cdp*'}} | ForEach-Object {{ Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }}"], timeout=30)
proc=subprocess.Popen([CHROME,"--headless=new","--disable-gpu","--no-sandbox",f"--user-data-dir={UDD}","--remote-debugging-port=9333","--window-size=1440,900","about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
def targets():
    try:
        return json.load(urllib.request.urlopen("http://127.0.0.1:9333/json",timeout=5))
    except Exception:
        time.sleep(0.7); return None
t=None
for _ in range(20):
    t=targets()
    if t: break
print("targets:", [(x.get("type"), x.get("url")) for x in (t or [])], flush=True)
if not t: sys.exit("no cdp")
import websocket
def shoot(url, out):
    # create page target
    req=urllib.request.Request(f"http://127.0.0.1:9333/json/new?{urllib.parse.quote(url,safe='')}", method="PUT")
    page=json.load(urllib.request.urlopen(req,timeout=10))
    wsurl=page["webSocketDebuggerUrl"]
    import websocket as W
    ws=W.create_connection(wsurl, timeout=30)
    mid=[0]
    def cmd(method, params=None):
        mid[0]+=1; i=mid[0]
        ws.send(json.dumps({"id":i,"method":method,"params":params or {}}))
        while True:
            m=json.loads(ws.recv())
            if m.get("id")==i: return m
    cmd("Page.enable"); cmd("Runtime.enable")
    cmd("Emulation.setDeviceMetricsOverride",{"width":1440,"height":900,"deviceScaleFactor":1,"mobile":False})
    time.sleep(6)
    # scroll to top & wait for fonts/anim a bit
    cmd("Runtime.evaluate",{"expression":"window.scrollTo(0,0)"})
    time.sleep(2)
    r=cmd("Page.captureScreenshot",{"format":"png"})
    data=r.get("result",{}).get("data","")
    if data:
        open(out,"wb").write(base64.b64decode(data)); print("saved",out,len(data))
    else:
        print("no shot",url, json.dumps(r)[:400])
    try:
        urllib.request.urlopen(f"http://127.0.0.1:9333/json/close/{page['id']}",timeout=5)
    except Exception: pass
    ws.close()
shoot("https://www.lxlcreative.co.uk/", r"D:\7\lxl-creative-study\original-clone\live-shot.png")
shoot("http://localhost:8917/", r"D:\7\lxl-creative-study\original-clone\clone-shot.png")
proc.terminate()
print("done")
