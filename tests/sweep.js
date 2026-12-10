const A=require('../engine.js');let fails=0;const bad=m=>{fails++;console.log('FAIL',m)};
const ANC='wzcagczvfcaxgab',OK=/^[a-zA-H]+$/;
Object.assign(A.P,{MU:0,INS:0,DEL:0,DUP:0,BOTCH:0,MUEVO:0,FACEB:0});
let w=new A.World(30,30,ANC);for(let u=0;u<400;u++)w.step();
let n=0,diff=0;for(const o of w.grid)if(o){n++;if(o.g!==ANC)diff++}
console.log('fidelity: pop',n,'changed genomes',diff);if(diff||n<800)bad('fidelity');
{const sp=w.speciesSample();console.log('species in clone dish:',sp.total);if(sp.total!==1)bad('clone dish should be one species')}
if(!A.similar('abcdefghij','abcdefghiz',0.9)||A.similar('abcdefghij','abcdefghyz',0.9))bad('identity check');
for(const mu of [0.01,0.02]){Object.assign(A.P,{MU:mu,INS:0.15,DEL:0.05,DUP:0.05});w=new A.World(30,30,ANC);
 for(let u=1;u<=1500;u++){w.step();if(u%100)continue;let pop=0;
  for(const o of w.grid){if(!o)continue;pop++;const L=o.g.length;
   if(L<A.P.LMIN||L>A.P.LMAX)bad(`len ${L} mu${mu} u${u}`);
   if(!OK.test(o.g))bad('letters');
   if(!(o.merit>0&&isFinite(o.merit)))bad('merit '+o.merit);
   if(o.fit<0||!isFinite(o.fit))bad('fit '+o.fit);
   if(o.len>o.mem.length||o.L0!==o.g.length)bad('mem/L0 mismatch');
   for(const h of o.h)if(h<0||h>=o.len||!Number.isInteger(h))bad('head '+h);}
  if(!pop)bad('extinct mu'+mu+' u'+u);}
 const s=w.stats();console.log('mu',mu,'pop',s.n,'len',s.len.toFixed(1));}
Object.assign(A.P,{MU:0.02,INS:0.15,DEL:0.05});w=new A.World(30,30,ANC);let grew=0;
for(let u=0;u<800;u++){const before=new Map();w.grid.forEach((o,i)=>{if(o)before.set(o,o.g.length)});w.step();for(const [o,L] of before)if(o.g.length>L)grew++}
console.log('parents that grew at divide:',grew);if(grew)bad('parent growth');
const inp=[(15<<24|0x123456)>>>0,(51<<24|0xabcdef)>>>0,(85<<24|0x0f0f0f)>>>0];
for(const t of A.TASKS){const d=new Uint8Array(A.TASKS.length);const o=t.f(inp[0],inp[1],inp[2])>>>0;A.checkTasks(o,inp,d);if(!d[A.TASKS.indexOf(t)])bad('task '+t.id)}
{const d=new Uint8Array(A.TASKS.length);A.checkTasks(0x12345678,inp,d);if(d.some(x=>x))bad('false positive task on junk')}
console.log(fails?fails+' FAILURES':'ALL CHECKS PASSED');
