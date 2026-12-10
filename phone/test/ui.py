# Runs the interface in a desktop browser against a stand-in for the Android bridge.
import json, pathlib, sys, time
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent / 'assets'
shots = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/phone-shots'); shots.mkdir(parents=True, exist_ok=True)
MOCK = """
const now=Date.now(),P={},C=[{id:1,lookup:'a',name:'أحمد محمد',photo:'',star:true,nums:[{n:'0501234567',label:'الجوال'},{n:'0114567890',label:'العمل'}]},
 {id:2,lookup:'b',name:'سارة <img src=x onerror=alert(1)>',photo:'',star:false,nums:[{n:'0508884412',label:'الجوال'}]}];
for(let i=0;i<150;i++)C.push({id:10+i,lookup:'l'+i,name:'شخص '+i,photo:'',star:false,nums:[{n:'055'+(1000000+i),label:'الجوال'}]});
const L=[{id:1,n:'0501234567',type:2,date:now-3e5,dur:134,name:'أحمد محمد'},{id:2,n:'0559876543',type:3,date:now-9e5,dur:0,name:''},{id:3,n:'0559876543',type:3,date:now-1e6,dur:0,name:''},{id:4,n:'',type:1,date:now-9e7,dur:52,name:''}];
window.CALL={state:'ringing',number:'0501234567',name:'أحمد محمد',saved:true,photo:'',since:0};window.did=[];
const base={isDefault:()=>true,hasPerms:()=>true,contacts:()=>JSON.stringify(C),log:()=>JSON.stringify(L),get:(k,d)=>k in P?P[k]:d,set:(k,v)=>{P[k]=v},pending:()=>'',reminders:()=>JSON.stringify([{id:1,n:'0501234567',name:'أحمد محمد',at:now+36e5}]),
 hasPin:()=>!!P._pin,checkPin:p=>p===P._pin,setPin:(o,p)=>{P._pin=p;return true},canBiometric:()=>true,callState:()=>JSON.stringify(window.CALL),imported:()=>JSON.stringify({app:'nuwa-phone',at:now,contacts:[],log:[]}),restoreLog:()=>0,inCall:()=>false};
window.Native=new Proxy(base,{get:(t,k)=>k in t?t[k]:(...a)=>{window.did.push([k,...a]);return true}});
"""
def serve(route):
    p = route.request.url.split('appassets.androidplatform.net/')[1].split('?')[0].split('#')[0]
    f = root / p
    kind = {'html':'text/html','css':'text/css','js':'application/javascript','ttf':'font/ttf','png':'image/png','jpg':'image/jpeg'}.get(p.rsplit('.',1)[-1], 'text/plain')
    route.fulfill(body=f.read_bytes() if f.is_file() else b'', content_type=kind + '; charset=utf-8', status=200 if f.is_file() else 404)
errors, bad = [], []
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for (w, h, tag) in [(390, 844, 'tall'), (360, 640, 'short')]:
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.on('pageerror', lambda e: errors.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errors.append(m.text))
        pg.on('dialog', lambda d: (bad.append('script ran from a contact name'), d.dismiss()))
        pg.add_init_script(MOCK); pg.route('https://appassets.androidplatform.net/**', serve)
        pg.goto('https://appassets.androidplatform.net/index.html'); pg.wait_for_timeout(700)
        for v in ['con','pad','log','fav','set','block','blocklist','prefixes','blockedlog','backup','speed','notes','stats','look','quick','security','add','detail']:
            pg.evaluate("v=>{stack=[];view=v;args={n:'0501234567'};render()}", v); pg.wait_for_timeout(250)
            pg.screenshot(path=str(shots / f'{tag}-{v}.png'))
        pg.evaluate("go('pad',null,true)")
        for k in ['0','5','0']:
            pg.locator('.key', has_text=k).first.click()
        assert pg.evaluate('typed') == '050'; assert 'أحمد' in pg.inner_text('#app')
        pg.evaluate("go('block',null,true)"); pg.get_by_text('غير المسجلين').click(); assert pg.evaluate("get('bUnknown')") == '1'
        pg.evaluate("go('con',null,true)"); box = pg.locator('.scroll'); 
        for i in range(8): box.evaluate('e=>{e.scrollTop=e.scrollHeight}'); pg.wait_for_timeout(60)
        assert 'شخص 149' in box.inner_text()
        pg.evaluate("setPin=Native.setPin('', '1234');paused()"); pg.wait_for_timeout(200); pg.screenshot(path=str(shots / f'{tag}-lock.png'))
        for k in '1234': pg.locator('.key', has_text=k).first.click()
        assert pg.evaluate('locked') is False
        pg.goto('https://appassets.androidplatform.net/index.html#call'); pg.reload(); pg.wait_for_timeout(600); pg.screenshot(path=str(shots / f'{tag}-ringing.png'))
        for st in ['dialing','active']:
            pg.evaluate("s=>{CALL={...CALL,state:s,since:Date.now()-65000};callChanged()}", st); pg.wait_for_timeout(300); pg.screenshot(path=str(shots / f'{tag}-{st}.png'))
        assert '00:01:0' in pg.inner_text('#app') and 'يرن' not in pg.inner_text('#app')
        pg.get_by_text('لوحة الأرقام').click(); pg.locator('img[src="img/i_pad.png"]').click(); pg.wait_for_timeout(200)
        pg.locator('.key', has_text='5').first.click(); assert ['dtmf','5'] in pg.evaluate('did'); pg.screenshot(path=str(shots / f'{tag}-dtmf.png'))
        pg.close()
    b.close()
print('errors', errors, bad)
