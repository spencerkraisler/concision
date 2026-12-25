// follow the first organisms through one life cycle
const B=require('../engine.js');Object.assign(B.P,{SIZE:100,BODIES:100,GRAZ:0,MU:0,MUMIN:0});const w=new B.World(3);let last='';console.log(B.start());
const show=b=>Array.from(b.c,(v,k)=>v>=0?b.plan[k].t:'.').join('')+(b.air>0?'~':'');
for(let i=0;i<1500;i++){w.step();const s=w.B.slice(0,3).map(show).join(' ');if(s!==last&&i<700){const a=w.B[0];console.log(i,s,'E',a.E.toFixed(2),'pack',a.egg.toFixed(2))}last=s}
console.log('bodies',w.B.length,'splits',w.splits);
