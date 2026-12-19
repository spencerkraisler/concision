import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':390,'height':844})
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:errs.append(m.type+':'+m.text))
        await pg.goto('file://'+__import__('os').path.abspath('concision/index.html')+'');await pg.wait_for_timeout(4000)
        print(errs[:8]);await b.close()
asyncio.run(main())
