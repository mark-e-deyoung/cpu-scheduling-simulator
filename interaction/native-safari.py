import os,sys,time,json,urllib.request,subprocess,threading,functools,http.server
from pathlib import Path
from urllib.error import URLError
root=Path.cwd()
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
driver=subprocess.Popen(['/usr/bin/safaridriver','-p','4444'])
base='http://127.0.0.1:4444'
def req(method,path,data=None):
    raw=json.dumps(data).encode() if data is not None else None
    with urllib.request.urlopen(urllib.request.Request(base+path,data=raw,method=method,headers={'Content-Type':'application/json'}),timeout=30) as resp:
        return json.load(resp).get('value')
session=None
try:
    for _ in range(20):
        try: req('GET','/status');break
        except (URLError,ConnectionError):time.sleep(1)
    session=req('POST','/session',{'capabilities':{'alwaysMatch':{'browserName':'safari'}}})['sessionId']
    prefix='/session/'+session
    def execute(script,args=[]):return req('POST',prefix+'/execute/sync',{'script':script,'args':args})
    def click(selector):
        element=req('POST',prefix+'/element',{'using':'css selector','value':selector})
        req('POST',prefix+'/element/'+element['element-6066-11e4-a52e-4f735466cecf']+'/click',{})
    req('POST',prefix+'/url',{'url':f'http://127.0.0.1:{server.server_port}/interaction/index.html'})
    for n in range(5):
        click(f'#levels button:nth-child({n+1})')
        assert execute('return document.getElementById("levelLabel").textContent').startswith('L'+str(n))
        assert execute('return document.getElementById("clock").textContent').startswith('t = 0')
        click('#next')
        assert execute('return document.getElementById("clock").textContent').startswith('t = 1')
    print('PASS native Safari HTTP L0-L4 step transitions')
    Path('evidence-r4-safari').mkdir(exist_ok=True)
    (Path('evidence-r4-safari')/'report.json').write_text(json.dumps({'browser':'Safari','levels':5,'transport':'loopback HTTP','status':'passed'}))
finally:
    if session:
        try:req('DELETE','/session/'+session)
        except Exception:pass
    driver.terminate();server.shutdown()
