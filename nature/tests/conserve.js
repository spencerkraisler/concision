// Carbon is conserved exactly, every update, under random settings. Also checks cell and organism invariants.
const N=require('../engine.js');const P=N.P,base={...P};let fails=0;const bad=m=>{fails++;console.log('FAIL',m)};
const pick=a=>a[Math.floor(Math.random()*a.length)];
for(let run=0;run<6;run++){Object.assign(P,base,{W:pick([16,24,32]),H:pick([16,24,32]),WRAP:pick([0,1]),PRED:pick([0,1]),BOTCH:pick([0,1]),
  MUEVO:pick([0,1]),MU:pick([0.005,0.02]),CMAX:pick([8,12,30]),LIFE:pick([100,400]),NUTR:pick([2,8,20]),DIFF:pick([3,5,9]),LIGHT:pick([1,3,6]),CHECK:1});
  const s=`run ${run} ${P.W}x${P.H} wrap${P.WRAP} pred${P.PRED} cmax${P.CMAX}`;let w;
  try{w=new N.World(P.W,P.H);for(let u=1;u<=600;u++){if(u===200)w.drop(N.ANC_PRED,10);w.step();
    if(u%50)continue;
    for(let i=0;i<w.N;i++){const o=w.grid[i];if(w.F[i]<0||!Number.isInteger(w.F[i]))bad(s+' bad free carbon');
      if(o){if(o.i!==i)bad(s+' index');if(o.dead)bad(s+' dead in grid');if(!(o.c>=1)||!Number.isInteger(o.c))bad(s+' carbon '+o.c);
        if(o.c>P.CMAX)bad(s+' over cap');if(!(o.debt>=0&&o.debt<1))bad(s+' debt '+o.debt);if(o.diet<0||o.diet>2)bad(s+' diet');if(!new RegExp('^['+N.LET+']+$').test(o.g))bad(s+' letters');if(o.mu<P.MUMIN-1e-12||o.mu>P.MUMAX+1e-12)bad(s+' mu');
        for(const h of o.h)if(h<0||h>=o.len)bad(s+' head')}}}
    const t=w.stats();console.log(s,'pop',t.n,'plants',t.plants,'animals',t.animals,'free',t.free,'live',t.live,'C',t.C);
  }catch(e){bad(s+' '+e.message)}}
console.log(fails?fails+' FAILURES':'ALL CHECKS PASSED');process.exit(fails?1:0);
