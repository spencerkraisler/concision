const A=require('../engine.js');const P=A.P;
const anc='wzcagczvfcaxgab',par='wzcagczvyopcufcaxgab';
let bad=[];function chk(w,u){const G=w.grid;
 for(let i=0;i<G.length;i++){const o=G[i];if(!o)continue;const tag=`u${u} i${i}`;
  if(!/^[a-zA-H]+$/.test(o.g))bad.push(tag+' genome chars');
  if(o.g.length>Math.max(P.LMAX,15)||o.g.length<P.LMIN)bad.push(tag+' len '+o.g.length);
  if(!isFinite(o.merit)||o.merit<=0)bad.push(tag+' merit '+o.merit);
  if(!isFinite(o.credit))bad.push(tag+' credit');
  if(o.mu!=null&&(!(o.mu>=0.001-1e-12&&o.mu<=0.05+1e-12)))bad.push(tag+' mu '+o.mu);
  if(o.len>o.mem.length)bad.push(tag+' len>mem');
  if(o.h.some(x=>!(x>=0&&x<o.len)))bad.push(tag+' head oob');
  if(!isFinite(o.hue))bad.push(tag+' hue');
  if(!(o.face>=0&&o.face<8)||!(o.tag>=0&&o.tag<256)||o.inbox.length>4||w.grid[o.i]!==o)bad.push(tag+' face/tag/inbox/pos');
  if(!w.clades.has(o.clade||0))bad.push(tag+' clade missing');
  if(o.para){const p=o.para;if(!isFinite(p.credit))bad.push(tag+' pcredit');if(p.vir!=null&&!(p.vir>=0&&p.vir<=1))bad.push(tag+' vir');if(p.len>p.mem.length)bad.push(tag+' plen')}}
 const s=w.stats();for(const k of ['fit','len','gest','mu','plen'])if(!isFinite(s[k]))bad.push(`u${u} stat ${k}`);
 JSON.stringify(w.records());JSON.stringify(w.cladeSample());if(u%500==0)JSON.stringify(w.speciesSample());}
for(let run=0;run<6;run++){
 Object.assign(P,{WRAP:1,FACEB:0,MUEVO:0,BOTCH:0,DUP:0.05,MU:0.01,VIR:0.8,HSTEP:14});
 const w=new A.World(40,40,anc);
 for(let u=1;u<=2500;u++){
  if(u%200==0){P.MUEVO=Math.random()<.5?1:0;P.BOTCH=Math.random()<.5?1:0;P.DUP=[0,0.05][Math.random()*2|0];
   P.MU=[0.002,0.005,0.01,0.02,0.03][Math.random()*5|0];P.VIR=[0.2,0.5,0.8,1][Math.random()*4|0];P.HSTEP=[0,14,45][Math.random()*3|0];P.FACEB=Math.random()<.5?1:0;P.WRAP=Math.random()<.5?1:0;P.VIREVO=Math.random()<.5?1:0;P.VERT=[0,0.5,1][Math.random()*3|0]}
  if(u==600||u==1500)w.seedParasites(par,20);
  w.step();if(u%100==0)chk(w,u);
  if(!w.grid.some(o=>o)){console.log('run',run,'extinct at',u);break}}
 const s=w.stats();console.log('run',run,'n',s.n,'len',s.len.toFixed(1),'tasks',s.tc.filter(x=>x).length,'bad',bad.length);}
console.log(bad.length?[...new Set(bad.map(b=>b.replace(/^u\d+ i\d+ /,'')))].slice(0,20):'FUZZ OK');
