# Click through every tab, color mode and setting; tap cells; save; release predators; start new dishes in both sizes.
# Reports page errors and problems. Run from the repository root. Needs Playwright and Chromium.
import asyncio,os
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
        errs=[];pg.on('pageerror',lambda e:errs.append('pageerror: '+str(e)));pg.on('console',lambda m:errs.append(m.type+': '+m.text) if m.type=='error' else None)
        await pg.goto('file://'+os.path.abspath('nature/index.html'));await pg.wait_for_timeout(6000)
        probs=[]
        for m in ['lin','diet','body','cx','c','df','free']:
            await pg.click('#bView');await pg.click(f'#mode [data-m={m}]');await pg.wait_for_timeout(150)
            if not await pg.evaluate("document.querySelector('#mView').hidden"):probs.append('view menu stays open after picking '+m)
        lab=await pg.text_content('#bView')
        if 'Free carbon' not in lab:probs.append('view button label wrong: '+lab)
        await pg.click('#bStats');await pg.wait_for_timeout(200)
        if await pg.evaluate("document.querySelector('#mStats').hidden"):probs.append('stats menu does not open')
        sp=await pg.text_content('#sPl')
        if sp.strip() in ('','–'):probs.append('stats empty: '+sp)
        await pg.mouse.click(5,830);await pg.wait_for_timeout(200)
        if not await pg.evaluate("document.querySelector('#mStats').hidden"):probs.append('stats menu does not close on outside tap')
        await pg.click('#bView');await pg.click('#mode [data-m=lin]')
        # tap many cells and check Organism tab text
        kinds=set()
        for x,y in [(20,20),(100,60),(200,100),(300,150),(350,170),(5,5),(180,90)]:
            await pg.click('.tabs [data-t=dish]');await pg.evaluate("scrollTo(0,0)");await pg.wait_for_timeout(100)
            box=await pg.eval_on_selector('#dish','e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width,r.height]}')
            await pg.mouse.click(box[0]+x*box[2]/358,box[1]+y*box[3]/358);await pg.wait_for_timeout(500)
            t=await pg.text_content('#oT');sm=await pg.text_content('#oSum');kinds.add(sm.split('.')[0][:20])
            if 'NaN' in sm or 'undefined' in sm:probs.append('bad org summary: '+sm)
            kv=await pg.text_content('#oKV')
            if 'NaN' in kv or 'undefined' in kv:probs.append('bad org stats: '+kv)
        await pg.click('#oRef');await pg.wait_for_timeout(300)
        tape=await pg.query_selector('#oTape i')
        if tape:
            await tape.click();ti=await pg.text_content('#tapInfo')
            if 'undefined' in ti:probs.append('tap info undefined: '+ti)
        # every letter in guide table has a description
        rows=await pg.eval_on_selector_all('#gI tr','r=>r.map(x=>x.textContent)')
        for r in rows:
            if 'undefined' in r:probs.append('instruction without description: '+r[:30])
        # graphs
        await pg.click('.tabs [data-t=graphs]');await pg.wait_for_timeout(800)
        # settings: toggle everything
        await pg.click('.tabs [data-t=set]')
        for sel in ['[data-p=PRED] [data-v="0"]','[data-p=PRED] [data-v="1"]','[data-p=LIGHT] [data-v="1"]','[data-p=LIGHT] [data-v="6"]','[data-p=MUEVO] [data-v="0"]','[data-p=MU] [data-v="0.02"]','[data-p=MUEVO] [data-v="1"]','[data-p=MU] [data-v="0.0075"]','[data-p=NIGHT] [data-v="0"]','[data-p=NIGHT] [data-v="10"]','[data-p=HSTEP] [data-v="30"]','[data-p=WIDE] [data-v="1"]']:
            await pg.click(sel);await pg.wait_for_timeout(80)
        await pg.click('#reset');await pg.click('#reset');await pg.wait_for_timeout(3000)
        ar=await pg.evaluate("document.querySelector('#dish').style.aspectRatio")
        if ar.replace(' ','')!='200/200':probs.append('big dish aspect wrong: '+ar)
        await pg.click('[data-p=WIDE] [data-v="0"]');await pg.click('#reset');await pg.click('#reset');await pg.wait_for_timeout(3000)
        ar=await pg.evaluate("document.querySelector('#dish').style.aspectRatio")
        if ar.replace(' ','')!='100/100':probs.append('small dish aspect wrong: '+ar)
        await pg.click('.tabs [data-t=dish]');await pg.click('#bRel');await pg.click('#seedP');await pg.wait_for_timeout(1500)
        await pg.click('#play');await pg.wait_for_timeout(1500);u1=await pg.text_content('#dU');await pg.wait_for_timeout(1500);u2=await pg.text_content('#dU')
        if u1!=u2:probs.append('pause does not stop: '+u1+' -> '+u2)
        if await pg.evaluate("document.querySelector('#step').hidden"):probs.append('step button hidden while paused')
        s0=await pg.text_content('#dU');await pg.click('#step');await pg.wait_for_timeout(600);s1=await pg.text_content('#dU')
        if int(s1.split()[1].replace(',',''))!=int(s0.split()[1].replace(',',''))+1:probs.append('step did not advance one update: '+s0+' -> '+s1)
        await pg.click('#play');t0=await pg.text_content('#dU');await pg.wait_for_timeout(10000);t1=await pg.text_content('#dU')
        print('speed (wide dish, headless, while another sim runs):',t0,'->',t1,'in 10 s')
        print('tapped kinds:',kinds);print('problems:',probs);print('errors:',errs[:10]);await b.close()
asyncio.run(main())
