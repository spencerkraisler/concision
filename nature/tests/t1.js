// The plant ancestor divides, and the hand-written predator eats, breathes and divides.
const N=require('../engine.js');const P=N.P;let fails=0;const bad=m=>{fails++;console.log('FAIL',m)};
Object.assign(P,{MU:0,MUEVO:0,INS:0,DEL:0,DUP:0,CHECK:1});
{const w=new N.World(16,16);let u=0;while(w.births===0&&u<100){w.step();u++}
 console.log('plant ancestor first divides at update',u);if(!w.births)bad('plant never divides');
 for(let k=0;k<200;k++)w.step();let n=0,diff=0;for(const o of w.grid)if(o){n++;if(o.g!==N.ANC_PLANT)diff++}
 console.log('plants after 200 more updates',n,'changed genomes',diff);if(diff)bad('fidelity');if(n<128)bad('plants did not fill the dish')}
{const w=new N.World(32,32);for(let k=0;k<200;k++)w.step();w.drop(N.ANC_PRED,10);const ps=[];for(const o of w.grid)if(o&&o.g===N.ANC_PRED)ps.push(o);
 for(let k=0;k<100;k++)w.step();const ate=ps.reduce((a,o)=>a+o.cB,0),kids=ps.reduce((a,o)=>a+o.kids,0);
 console.log('10 predators over 100 updates: carbon eaten',ate,'children',kids);if(!ate)bad('predators never ate');if(!kids)bad('predators never reproduced')}
console.log(fails?fails+' FAILURES':'ALL CHECKS PASSED');process.exit(fails?1:0);
