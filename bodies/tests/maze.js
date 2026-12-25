// top half open water, bottom half a dense maze with a few doors, in the largest dish: node maze.js 1,2 1 24000 (seeds, maze or not, ticks)
const B=require('../engine.js'),fs=require('fs');
exports.make=(seed,on=true)=>{Object.assign(B.P,{SIZE:300,WRAP:0,BODIES:2000,LIGHT:.25,ROOM:4.5,GRAZ:8});B.setSize(300);const X=B.WX,Y=B.WY,g=new Uint8Array(X*Y);let a=seed*7919+13;const R=()=>{a=(a*48271)%2147483647;return a/2147483647};
 if(on){const P=5,nx=Math.floor((X-1)/P),y0=112,ny=Math.floor((Y-y0-1)/P);   // rooms of 4 squares, walls of 1
  const wall=(x,y)=>{if(x>=0&&y>=0&&x<X&&y<Y)g[y*X+x]=1};const ox=Math.floor((X-(nx*P+1))/2);
  for(let y=y0;y<=y0+ny*P;y++)for(let x=ox;x<=ox+nx*P;x++)if((y-y0)%P===0||(x-ox)%P===0)wall(x,y);
  if(ox>0)for(let y=y0;y<Y;y++)for(let x=0;x<ox;x++)wall(x,y);for(let y=y0;y<Y;y++)for(let x=ox+nx*P;x<X;x++)wall(x,y);for(let y=y0+ny*P;y<Y;y++)for(let x=0;x<X;x++)wall(x,y);
  const open=(i,j,d)=>{for(let k=1;k<P;k++){const x=ox+i*P+(d===0?P:k),y=y0+j*P+(d===0?k:P);g[y*X+x]=0}};
  const seen=new Uint8Array(nx*ny),st=[[Math.floor(R()*nx),Math.floor(R()*ny)]];seen[st[0][1]*nx+st[0][0]]=1;
  while(st.length){const[i,j]=st[st.length-1],o=[[1,0],[-1,0],[0,1],[0,-1]].filter(([u,v])=>i+u>=0&&j+v>=0&&i+u<nx&&j+v<ny&&!seen[(j+v)*nx+i+u]);if(!o.length){st.pop();continue}const[u,v]=o[Math.floor(R()*o.length)];if(u)open(Math.min(i,i+u),j,0);else open(i,Math.min(j,j+v),1);seen[(j+v)*nx+i+u]=1;st.push([i+u,j+v])}
  for(let k=0;k<nx*ny*.12;k++){const i=Math.floor(R()*(nx-1)),j=Math.floor(R()*(ny-1));open(i,j,R()<.5?0:1)}      // a few loops
  for(let k=0;k<5;k++){const i=Math.floor((k+.5)*nx/5);for(let q=1;q<P;q++)g[y0*X+ox+i*P+q]=0}}              // five doors
 B.setWalls(g);return new B.World(seed*517)};
exports.B=B;exports.line=224;
if(require.main===module){const[,,seeds,on,T]=process.argv;for(const s of seeds.split(',').map(Number)){const w=exports.make(s,on==='1');const log=[],t0=Date.now();
 const snap=()=>{const r=[0,1].map(h=>{const L=w.B.filter(b=>(b.y>224?1:0)===h),k=[0,0,0,0,0,0,0];let ext=0,pl=0;for(const b of L){for(let i=0;i<7;i++)k[i]+=b.k[i];pl+=b.plan.length;let m=0;for(const p of b.plan)for(const q of b.plan)m=Math.max(m,(p.x-q.x)**2+(p.y-q.y)**2);ext+=Math.sqrt(m)}const n=k.reduce((a,b)=>a+b,0)||1,N=L.length||1;return{b:L.length,n,size:+(n/N).toFixed(1),plan:+(pl/N).toFixed(1),len:+(ext/N).toFixed(1),shell:+(100*k[2]/n).toFixed(1),swim:+(100*k[3]/n).toFixed(1),eye:+(100*k[4]/n).toFixed(1),mouth:+(100*k[5]/n).toFixed(1),leaf:+(100*k[1]/n).toFixed(1),germ:+(100*k[6]/n).toFixed(1),g:w.g.filter(g=>(g.y>224?1:0)===h).length}});return{t:w.t,r}};
 for(let i=0;i<+T&&w.n;i++){w.step();if(w.t%1000===0)log.push(snap())}
 const top=[0,1].map(h=>{const c=new Map();for(const b of w.B)if((b.y>224?1:0)===h){const o=c.get(b.dna)||{n:0,p:b.plan.map(q=>q.t).join(''),dna:b.dna};o.n++;c.set(b.dna,o)}return[...c.values()].sort((a,b)=>b.n-a.n).slice(0,3)});
 fs.appendFileSync(process.env.OUT||'maze.txt',JSON.stringify({s,on,sec:(Date.now()-t0)/1000,log,top})+'\n')}}
