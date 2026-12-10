"""Build index.html from page.html and engine.js.

engine.js is the simulation (it also loads in Node for the tests).
page.html is the app with the placeholder /*ENGINE*/ where the engine goes.
"""
p = open('page.html').read()
s = open('engine.js').read()
s = s.replace('if(typeof module!=="undefined")module.exports=AV;', '')
open('index.html', 'w').write(p.replace('/*ENGINE*/', s))
print('wrote index.html')
