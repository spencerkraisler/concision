// rules for germ cells
const B=require('../engine.js');Object.assign(B.P,{SIZE:100,BODIES:75});const DEF={...B.P},err={};const bad=(k,m)=>{(err[k]=err[k]||[0,m])[0]++};
{let from=0,boxed=0,multi=0;for(const seed of[1,2]){const w=new B.World(seed),S=w.split.bind(w);let room=1e9,over=0;
 w.split=(b,k)=>{const pl=b.plan;if(pl.T[k]!==6||b.c[k]<0)bad('not a living germ cell');if(b.egg<pl.D[1]-1e-6)bad('split without the energy');const n=b.n,g=b.k[6],kids=b.rec.kids,ok=S(b,k);
  if(ok){from++;if(g>1)multi++;const o=w.B[w.B.length-1];if(b.n!==n-1||b.k[6]!==g-1||b.c[k]>=0)bad('parent kept the cell');if(b.egg!==0||b.rec.kids!==kids+1)bad('parent books');if(Math.abs(o.E-o.plan.D[1])>1e-9)bad('energy carried');
   for(let i=0;i<w.top;i++)if(w.on[i]&&w.own[i]!==o&&Math.hypot(B.miX(w.wx[i]-o.tx),B.miY(w.wy[i]-o.ty))<B.P.ROOM-.05)over++;for(const j of pl[k].n)if(pl.T[j]===6&&pl[j].n.length===1&&pl[j].n[0]===k)bad('hangs from a germ')}else if(b.n!==n||b.k[6]!==g)bad('failed split changed the body');return ok};
 for(let i=0;i<15000;i++)w.step();if(w.births!==w.splits+1)bad('birth without a split',w.births+' '+w.splits);if(over)bad('landed too close',over)}console.log('splits checked',from,'from bodies with several germ cells',multi)}
{ // which germ cell leaves: should be even. A core with three arms, one germ on each
 Object.assign(B.P,DEF,{GRAZ:0,MU:0,MUMIN:0,BODIES:2,AGECOST:0});const d=JSON.stringify([0,2,[['L',6,1,-1,1,0],['L',6,1,-1,1,2],['L',6,1,-1,1,4],['G',1,1,0,1,0],['G',1,1,1,1,0],['G',1,1,2,1,0]],1e6,.1]);const w=new B.World(2,d),c={},S=w.split.bind(w),b=w.B[0];let all=0;w.split=(o,k)=>{if(o.k[6]===3)all++;const ok=S(o,k);if(ok)c[k]=(c[k]||0)+1;return ok};
 for(let i=0;i<60000;i++){w.step();for(const o of w.B)if(o!==b&&!(o.air>0)){w.die(o)}}console.log('germ cell that left, by place',JSON.stringify(c),'regrown each time',w.B.includes(b)&&b.rec.kids);}
{ // price: a germ cell costs the setting plus life span, and a body too small to store it never grows one
 Object.assign(B.P,DEF,{GRAZ:0,MU:0,MUMIN:0,GERM:12});const mk=n=>JSON.stringify([0,2,[['L',n,1,-1,1,0],['G',1,1,0,1,0]],1e3,.1]);for(const n of[4,5,6,7]){const w=new B.World(2,mk(n));for(let i=0;i<900;i++)w.step();console.log(n+1,'cells can store',2*(n+1)+1,'price',B.germCost(1000),'bodies after 900 ticks',w.B.length)}
 const s=new B.World(2,JSON.stringify([0,2,[['L',7,1,-1,1,0]],1e3,.1]));for(let i=0;i<900;i++)s.step();if(s.B.length!==1)bad('sterile body bred')}
{ // the early gene: breeds before the body is finished
 for(const e of[0,1]){Object.assign(B.P,DEF,{GRAZ:0,MU:0,MUMIN:0});const w=new B.World(2,JSON.stringify([e,2,[['L',30,1,-1,1,0],['L',8,1,-1,1,2],['G',1,1,1,1,0]],5e3,.1])),b=w.B[0];let at=0;for(let i=0;i<3000&&!at;i++){w.step();if(b.rec.kids)at=b.n}console.log('early',e,'first split at',at,'of',b.plan.length,'cells')}}
{ // plans: germs last, always at a tip, never a parent
 const w=new B.World(5);let d=B.start(),n=0,none=0;for(let i=0;i<20000;i++){d=w.mutate(d,.05);const p=B.grow(d);p.forEach((c,k)=>{if((c.t==='G')!==(k>=p.body))bad('germ order');if(c.t==='G'){n++;if(!c.n.some(j=>j<p.body))bad('floating germ')}});p.D[2].forEach((g,i)=>{if(g[0]!=='G')return;p.D[2].forEach((h,j)=>{if(h[3]===i&&p.use[j])bad('limb grew from a germ')})});if(!p.some(c=>c.t==='G')){none++;d=B.start()}if(p.D[2].length>50)d=B.start()}console.log('germ cells in random plans',n,'mutants that lost their last one',none)}
console.log('GERM ERRORS',err);
