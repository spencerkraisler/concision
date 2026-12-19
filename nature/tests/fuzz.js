// Random settings, many short runs. Checks conservation every update and every invariant every 25 updates.
const N=require('../engine.js');const P=N.P,base={...P};let fails=0;const bad=m=>{fails++;if(fails<20)console.log('FAIL',m)};
const pick=a=>a[Math.floor(Math.random()*a.length)];const runs=+process.argv[2]||20;
for(let run=0;run<runs;run++){Object.assign(P,base,{WRAP:pick([0,1]),PRED:pick([0,1]),SPEC:pick([0,1]),MUEVO:pick([0,1]),MU:pick([0.0025,0.02,0.05]),
  CMAX:pick([6,12,30]),LIFE:pick([50,400]),ROT:pick([0,0.03,0.5]),DIFF:pick([2,5,9]),LIGHT:pick([1,3,6]),BITE:pick([1,4,10]),AMAX:pick([0,3,30]),COPYN:pick([1,3,1000]),SHARE:pick([0,0.25,0.5]),PBIT:pick([0,0.003,0.1]),MATCHPOW:pick([1,2]),SPECPOW:pick([1,2]),EFF:pick([0.5,0.75,1]),SHADE:pick([0,3]),PREDAT:pick([0,50]),CHECK:1});
  const W=pick([8,20,40]);const s=`run ${run} ${W} pred${P.PRED} spec${P.SPEC} cmax${P.CMAX} mu${P.MU}`;
  try{const w=new N.World(W,W);for(let u=1;u<=400;u++){if(u%100===50)w.drop(pick([N.ANC_PRED,N.ANC_PLANT,'wycagcy'+N.LET[N.OP.photo]+N.LET[N.OP.stick]+'vfcaxgab']),5);w.step();if(u%25)continue;
    const seen=new Set();
    for(let i=0;i<w.N;i++){const o=w.grid[i];if(w.CO2[i]<0||w.O2[i]<0||w.corpse[i]<0||!Number.isInteger(w.CO2[i]))bad(s+' bad air/corpse count');
      if(!o)continue;if(seen.has(o))bad(s+' organism in two cells');seen.add(o);
      if(w.corpse[i]>0)bad(s+' organism on corpse');if(o.i!==i)bad(s+' index');if(o.dead)bad(s+' dead in grid');
      if(!(o.c>=1)||!Number.isInteger(o.c))bad(s+' carbon '+o.c);if(!(o.e>0)||o.e>P.EMAX+1e-9)bad(s+' energy '+o.e);
      if(o.arm<0||o.arm>P.AMAX)bad(s+' shell '+o.arm);if(!new RegExp('^['+N.LET+']+$').test(o.g))bad(s+' letters');
      if(o.g.length<P.LMIN||o.g.length>P.LMAX)bad(s+' length '+o.g.length);if(o.life>P.LIFE+1)bad(s+' too old');
      if(!(o.fp>=0&&o.fp<=1&&o.fb>=0&&o.fb<=1))bad(s+' skills');for(const h of o.h)if(h<0||h>=o.len)bad(s+' head');
      for(let d=0;d<8;d++)if(o.bonds>>d&1){const k=w.cell(i,d),q=k<0?null:w.grid[k];if(!q||!(q.bonds>>((d+4)%8)&1))bad(s+' one-sided bond')}
      if(o.pend!=null&&!new RegExp('^['+N.LET+']+$').test(o.pend))bad(s+' pending genome')}}
  }catch(e){bad(s+' '+e.message)}}
console.log(fails?fails+' FAILURES':'ALL CHECKS PASSED ('+runs+' runs)');process.exit(fails?1:0);
