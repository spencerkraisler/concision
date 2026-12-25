// the lineage color walk: step size, no drift toward any side, even cover of the sphere
const B=require('../engine.js');const w=new B.World(3);let s=0,n=0,m=[0,0,0],bad=0,q=[0,0,1];const N=200000;let far=0;
for(let i=0;i<N;i++){const p=q;q=w.hop(p);const a=Math.acos(Math.min(1,p[0]*q[0]+p[1]*q[1]+p[2]*q[2]));s+=a*a;if(Math.abs(Math.hypot(...q)-1)>1e-9)bad++;for(let k=0;k<3;k++)m[k]+=q[k]/N;if(Math.abs(q[2])>.8)far++}
console.log('rms step',(Math.sqrt(s/N)*180/Math.PI).toFixed(2),'want',B.P.HSTEP,'| mean point',m.map(v=>v.toFixed(3)).join(' '),'want 0 0 0 | share near a pole',(far/N).toFixed(3),'want 0.200 | off the sphere',bad);
for(let i=0;i<20000;i++)w.step();let k=0;for(const b of w.B)for(const c of w.B)if(b.dna===c.dna&&b.mom===c.mom&&b!==c&&b.tint!==c.tint)k++;console.log('bodies',w.B.length,'colors',new Set(w.B.map(b=>b.tint.join())).size);
