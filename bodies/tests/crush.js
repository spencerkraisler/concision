const B=require('../engine.js');if(!process.env.BIG)Object.assign(B.P,{SIZE:100,BODIES:75});(process.argv[2]||'').split(',').forEach(k=>{const[p,v]=k.split('=');if(p in B.P)B.P[p]=+v});B.P.MU=B.P.MUMIN=0;
const d=JSON.stringify([0,2,[['L',3,1,-1,1,0],['L',2,1,-1,1,2],['F',2,6,-1,1,1],['E',1,8,-1,1,3],['L',4,1,-1,1,4],['G',1,1,0,1,0],['G',1,1,4,1,0]],1000,.1]);const w=new B.World(3,d);let n=0,c=0,gn=0,gb=0;
for(let t=0;t<6000;t++){w.step();if(t>2000&&t%50===0){for(let i=0;i<w.top;i++)if(w.on[i]){let m=9;for(let j=0;j<w.top;j++)if(w.on[j]&&w.own[j]!==w.own[i])m=Math.min(m,Math.hypot(B.miX(w.x[i]-w.x[j]),B.miY(w.y[i]-w.y[j])));n++;if(m<1.1)c++}
 for(const g of w.g){let z=0;for(let i=0;i<w.top;i++)if(w.on[i])z=Math.max(z,B.GR+B.RC-Math.hypot(B.miX(w.x[i]-g.x),B.miY(w.y[i]-g.y)));gn++;if(z>.3)gb++}}}
console.log((process.argv[2]||'').padEnd(30),'bodies',w.B.length,'| cells deep in another body',(100*c/n).toFixed(1)+'%','| grazers overlapping a cell',(100*gb/gn).toFixed(1)+'%');
