// Stress test for bonds. Sticky plants, a genome that bonds, unbonds and turns at random, and predators that eat bonded cells.
// Every update: each bond is on both cells, points at a living organism, bonded cells never moved, energy stays in range.
const N=require('../engine.js');const P=N.P,base={...P};let fails=0;const bad=m=>{fails++;if(fails<15)console.log('FAIL',m)};
const L=n=>N.LET[N.OP[n]];
const STICKY='wycagcy'+L('photo')+L('stick')+'vfcaxgab';
const BONDER='wycagcy'+L('photo')+L('stick')+L('rotate-r')+L('unbond')+L('rotate-r')+L('stick')+'vfcaxgab';
for(let run=0;run<8;run++){Object.assign(P,base,{WRAP:run%2,CHECK:1,MU:run<4?0:0.01,PREDAT:30});const W=[12,20,30][run%3];
  const w=new N.World(W,W,run%3===2?BONDER:STICKY);w.drop(BONDER,5);w.drop(STICKY,5);const pos=new Map();let maxBody=0,bondsSeen=0;
  try{for(let u=1;u<=300;u++){
    for(let i=0;i<w.N;i++){const o=w.grid[i];if(o&&o.bonds)pos.set(o,i)}
    w.step();
    for(let i=0;i<w.N;i++){const o=w.grid[i];if(!o)continue;if(o.e>P.EMAX+1e-9||!(o.e>0))bad(`run ${run} energy ${o.e}`);
      if(o.bonds){bondsSeen++;if(pos.has(o)&&pos.get(o)!==i&&o.bonds&&o.born!==w.update-1){/* a bonded cell may have been born bonded this update; otherwise it must not move */const was=pos.get(o);if(w.grid[was]!==o&&o.bonds)bad(`run ${run} bonded cell moved`)}}
      for(let d=0;d<8;d++)if(o.bonds>>d&1){const k=w.cell(i,d),q=k<0?null:w.grid[k];if(!q)bad(`run ${run} u${u} bond to empty cell`);else if(!(q.bonds>>((d+4)%8)&1))bad(`run ${run} u${u} one-sided bond`)}}
    pos.clear();const b=w.bodies();if(b.big>maxBody)maxBody=b.big}
  console.log(`run ${run} ${W}x${W} wrap${P.WRAP} largest body ${maxBody}, bonded cell-updates ${bondsSeen}, killed ${w.deaths.killed}, eaten ${w.deaths.eaten}`);
  if(!bondsSeen)bad(`run ${run} no bonds ever formed`)}catch(e){bad(`run ${run} ${e.message}`)}}
console.log(fails?fails+' FAILURES':'ALL CHECKS PASSED');process.exit(fails?1:0);
