const B=require('../engine.js');Object.assign(B.P,{SIZE:100,BODIES:100});const g=(...a)=>a,D=(G,e=0,p=1.6,l=1000)=>[e,p,G,l],L=g('L',1,1,-1,1,0),S=g('S',2,1,0,1,3);
const show=(n,a,b,w)=>{const x=B.distance(a,b),y=B.distance(b,a);console.log(n.padEnd(34),x.toFixed(4),'expected',w.toFixed(4),Math.abs(x-w)<1e-9&&Math.abs(x-y)<1e-9?'ok':'WRONG')};
show('same',D([L,S]),D([L,S]),0);show('one setting changed (of 2 genes+germ)',D([L,S]),D([L,g('S',3,1,0,1,3)]),1/6/3);show('gene added',D([L]),D([L,S]),1/3);show('life span changed',D([L]),D([L],0,1.6,900),1/4/2);
show('inserted first gene, links shift',D([L,S]),D([g('E',3,2,-1,1,4),L,g('S',2,1,1,1,3)]),1/4);
// against brute force over all pairs of bodies
const w=new B.World(4);for(let i=0;i<9000;i++)w.step();let s=0,n=0;for(let i=0;i<w.B.length;i++)for(let j=i+1;j<w.B.length;j++){s+=B.distance(w.B[i].plan.D,w.B[j].plan.D);n++}console.log('brute force',(s/n).toFixed(6),'fast',w.diversity().toFixed(6));
for(const seed of[1,2,3]){const w=new B.World(seed);const t=Date.now();for(let i=0;i<30000;i++)w.step();console.log('run',seed,w.hist.filter((_,i)=>i%Math.ceil(w.hist.length/12)===0).map(h=>h.div.toFixed(0)+'%').join(' '),'ms/step',((Date.now()-t)/30000).toFixed(2))}
let q=0;const x=new B.World(1);for(let i=0;i<30000;i++)x.step();const t0=process.hrtime.bigint();for(let i=0;i<20;i++){x.dist=null;x.diversity()}console.log('one full measurement, no cache:',(Number(process.hrtime.bigint()-t0)/2e7).toFixed(1),'ms');
