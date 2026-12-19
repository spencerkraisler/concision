"""Build the apps.

Concision: concision/index.html from concision/page.html and concision/engine.js.
Nature: nature/index.html from nature/page.html and nature/engine.js.
Each engine also loads in Node for the tests. Each page has the placeholder /*ENGINE*/ where its engine goes.
Run from the repository root.
"""
def build(page, engine, out, export):
    p = open(page).read()
    s = open(engine).read().replace(export, '')
    open(out, 'w').write(p.replace('/*ENGINE*/', s))
    print('wrote', out)

build('concision/page.html', 'concision/engine.js', 'concision/index.html', 'if(typeof module!=="undefined")module.exports=AV;')
build('nature/page.html', 'nature/engine.js', 'nature/index.html', 'if(typeof module!=="undefined")module.exports=NATURE;')
