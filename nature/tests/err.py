# Page errors in headless Chromium, plus screenshots of each tab. Run from the repository root.
import asyncio,os,sys
from playwright.async_api import async_playwright
OUT=sys.argv[1] if len(sys.argv)>1 else None
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.type+':'+m.text) if m.type in('error','warning') else None)
        await pg.goto('file://'+os.path.abspath('nature/index.html'));await pg.wait_for_timeout(9000)
        if OUT:await pg.screenshot(path=OUT+'/dish.png')
        await pg.click('#bRel');await pg.click('#seedP');await pg.wait_for_timeout(6000)
        for m in ['diet','cx','free','body','lin']:
            await pg.click('#bView');await pg.click(f'#mode [data-m={m}]');await pg.wait_for_timeout(300)
            if OUT:await pg.screenshot(path=OUT+f'/dish_{m}.png')
        await pg.click('#dish',position={'x':180,'y':90});await pg.wait_for_timeout(800)
        if OUT:await pg.screenshot(path=OUT+'/org.png',full_page=True)
        await pg.click('.tabs [data-t=graphs]');await pg.wait_for_timeout(1500)
        if OUT:await pg.screenshot(path=OUT+'/graphs.png',full_page=True)
        await pg.click('.tabs [data-t=set]');await pg.wait_for_timeout(300)
        if OUT:await pg.screenshot(path=OUT+'/set.png',full_page=True)
        print('update',await pg.text_content('#dU'));print('errors',errs[:8]);await b.close()
asyncio.run(main())
