# the wall pen, in Chrome through Playwright
from playwright.sync_api import sync_playwright
import os,shutil
U='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','index.html'));OUT=os.environ.get('OUT','/tmp')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('google-chrome') or None);er=[]
    def new(w=390,**k):
        c=b.new_context(viewport={'width':w,'height':740},device_scale_factor=2,has_touch=True,**k);g=c.new_page();g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:er.append(m.text) if m.type=='error' else None);g.goto(U);g.wait_for_timeout(400);return g
    amt=lambda g:g.evaluate("()=>{const o=JSON.parse(localStorage.getItem('bodies-walls')||'null');return o?[...atob(o.s)].reduce((s,c)=>{let v=c.charCodeAt(0);while(v){s+=v&1;v>>=1}return s},0):0}")
    def drag(g,*pts):
        x=g.locator('#dish').bounding_box();q=[(x['x']+a*x['width'],x['y']+c*x['height']) for a,c in pts];g.mouse.move(*q[0]);g.mouse.down();[g.mouse.move(*z,steps=8) for z in q[1:]];g.mouse.up();g.wait_for_timeout(250)
    g=new()
    for w in(390,375):
        g.set_viewport_size({'width':w,'height':740})
        for m in('cell','size','fit','line'):
            for s in('b','avg','fit','len'):
                g.click('#mB');g.click(f'[data-m={m}]');g.click('#sB');g.click(f'[data-s={s}]')
                if not g.evaluate("[...document.querySelectorAll('#mM button span')].every(e=>e.scrollWidth<=e.clientWidth)"):print('cut off at',w,g.inner_text('#mB'),g.inner_text('#sB'))
    g.set_viewport_size({'width':390,'height':740});g.click('#mB');g.click('[data-m=cell]');print('row fits',g.evaluate("[...document.querySelectorAll('#mM button span')].every(e=>e.scrollWidth<=e.clientWidth+1)"))
    g.click('#sB');g.click('[data-s=len]');g.wait_for_timeout(200);print('longest label fits',g.evaluate("[...document.querySelectorAll('#sB span')].every(e=>e.scrollWidth<=e.clientWidth+1)"),g.inner_text('#sB'));g.click('#sB');g.click('[data-s=b]')
    g.click('#wB');drag(g,(.1,.33),(.62,.33));a=amt(g);drag(g,(.38,.66),(.9,.66),(.9,.4));c=amt(g);print('draw',a,c,a>0 and c>a)
    g.click('#pen [data-v="0"]');drag(g,(.3,.25),(.3,.4));d=amt(g);print('erase',d,d<c);g.click('#wU');g.wait_for_timeout(250);print('undo',amt(g)==c)
    g.click('#wC');g.wait_for_timeout(250);print('clear',amt(g)==0);g.click('#wU');g.wait_for_timeout(250);print('undo clear',amt(g)==c)
    x=g.locator('#dish').bounding_box();s=g.context.new_cdp_session(g);X,Y=x['x']+180,x['y']+270;g.click('#pen [data-v="1"]')
    s.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':X-30,'y':Y,'id':1}]});tp=lambda ty,d:s.send('Input.dispatchTouchEvent',{'type':ty,'touchPoints':[] if ty=='touchEnd' else [{'x':X-d,'y':Y,'id':1},{'x':X+d,'y':Y,'id':2}]})
    tp('touchStart',30);[tp('touchMove',30+i*15) for i in range(1,8)];tp('touchEnd',0);g.wait_for_timeout(250);print('pinch leaves no mark',amt(g)==c,'zoomed',g.is_visible('#all'))
    drag(g,(.2,.2),(.8,.8));print('draw while zoomed',amt(g)>c);g.wait_for_timeout(1500);g.screenshot(path=OUT+'/w1.png');g.click('#wU');g.click('#all');g.wait_for_timeout(300)
    g.click('#wD');g.click('#spd [data-v="60"]');g.wait_for_timeout(12000);g.screenshot(path=OUT+'/w2.png')
    c=amt(g);g.reload();g.wait_for_timeout(700);print('kept after reload',amt(g)==c and c>0);g.click('[data-t=set]');g.click('#r0');g.wait_for_timeout(300);print('kept in a new dish',amt(g)==c)
    f=new(340,color_scheme='dark');f.click('#wB');drag(f,(.5,.1),(.5,.9));drag(f,(.05,.5),(.95,.5));f.wait_for_timeout(300);print('narrow',f.evaluate('document.documentElement.scrollWidth'));f.screenshot(path=OUT+'/w3.png')
    f.click('#play');f.wait_for_timeout(200);f.click('#wC');f.wait_for_timeout(300);print('clear while paused',amt(f)==0);print('errors',er)
