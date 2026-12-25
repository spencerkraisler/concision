from playwright.sync_api import sync_playwright
import shutil
from PIL import Image
import os
U='file://'+os.path.abspath(os.path.join(os.path.dirname(__file__),'..','index.html'))
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('google-chrome') or None);er=[]
    def new(init=None,**k):
        c=b.new_context(viewport={'width':390,'height':740},device_scale_factor=3,has_touch=True,**k);g=c.new_page()
        if init:g.add_init_script(init)
        g.on('pageerror',lambda e:er.append(str(e)));g.on('console',lambda m:er.append(m.text) if m.type=='error' else None);g.goto(U);return g
    T=lambda g:int(g.inner_text('#tick').split()[0].replace(',',''))
    g=new();g.click('#spd [data-v="60"]');g.wait_for_timeout(9000);g.screenshot(path='1.png')
    g.click('#play');g.wait_for_timeout(300);a=T(g);g.wait_for_timeout(600);print('pause holds',T(g)==a)
    for m in('size','fit','line'):
        g.click('#mB');g.click(f'[data-m={m}]');g.click('#sB') if False else None;g.wait_for_timeout(200);g.keyboard.press('Escape')
        if m=='line':g.wait_for_timeout(200);g.screenshot(path='2.png')
    print('colors change while paused: see picture');g.click('#play')
    for k in('fit','com','big'):
        g.click('[data-t=org]');g.click(f'[data-p={k}]');g.wait_for_timeout(250);print(k,g.inner_text('#lead')[:60],'| fitness',g.inner_text('#oF'),'| same DNA',g.inner_text('#oC'))
    g.click('#play');g.click('[data-p=big]');g.wait_for_timeout(200);g.click('#view [data-v=now]');g.wait_for_timeout(100);g.click('#find');g.wait_for_timeout(400);g.screenshot(path='3.png');g.click('#play')
    # pinch with two fingers
    bx=g.locator('#dish').bounding_box();g.click('#all');s=g.context.new_cdp_session(g);X,Y=bx['x']+180,bx['y']+270
    tp=lambda ty,d:s.send('Input.dispatchTouchEvent',{'type':ty,'touchPoints':[] if ty=='touchEnd' else [{'x':X-d,'y':Y,'id':1},{'x':X+d,'y':Y,'id':2}]})
    tp('touchStart',30);[tp('touchMove',30+i*15) for i in range(1,8)];tp('touchEnd',0);g.wait_for_timeout(200);print('pinch zooms',g.is_visible('#all'),'still on dish',g.is_visible('#dish'))
    g.click('[data-t=set]');g.click('#edge [data-v="0"]');g.evaluate("()=>{const e=document.getElementById('c-SIZE');e.value=300;e.dispatchEvent(new Event('input',{bubbles:true}));const f=document.getElementById('c-BODIES');f.value=1000;f.dispatchEvent(new Event('input',{bubbles:true}))}")
    g.click('#r0');g.wait_for_timeout(400);print('new dish at tick',T(g));g.wait_for_timeout(11000);g.screenshot(path='4.png');print('300 wide:',g.inner_text('#sB'),T(g),'ticks')
    g.reload();g.wait_for_timeout(500);g.click('[data-t=set]');print('size saved',g.inner_text('#o-SIZE'));g.click('#defs');print('restored',g.inner_text('#o-SIZE'),g.inner_text('#o-BODIES'))
    g.click('[data-t=graphs]');g.wait_for_timeout(600);print('graphs width',g.evaluate('document.documentElement.scrollWidth'))
    f=new("delete window.Worker");f.wait_for_timeout(2500);print('no threads: ticks',T(f),'page still answers',f.click('[data-t=guide]') is None and f.is_visible('#t-guide'))
    k=new("window.Worker=class{constructor(){setTimeout(()=>this.onerror&&this.onerror({}),50)}postMessage(){}terminate(){}}");k.wait_for_timeout(2500);print('blocked thread: ticks',T(k))
    d=new(color_scheme='dark');d.click('#spd [data-v="60"]');d.wait_for_timeout(5000);d.screenshot(path='5.png');print('errors',er)
o=Image.new('RGB',(1170*5,2220))
for i in range(5):o.paste(Image.open(f'{i+1}.png').convert('RGB'),(1170*i,0))
o.resize((1950,740)).save('two.png')
