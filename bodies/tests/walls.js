// rules for walls drawn by hand
const B=require('../engine.js'),DEF={...B.P},err={};const bad=(k,m)=>{(err[k]=err[k]||[0,m])[0]++};
const set=o=>{Object.assign(B.P,DEF,{SIZE:100,BODIES:75},o)};
let deep=0,cells=0,gdeep=0,gz=0;
function check(w){const S=B.WS,G=B.WG,at=(a,b)=>{if(B.P.WRAP){a=(a+B.WX)%B.WX;b=(b+B.WY)%B.WY}return a>=0&&b>=0&&a<B.WX&&b<B.WY&&G[b*B.WX+a]};
  const over=(x,y,r)=>{let m=0;const n=Math.ceil(r/S),a0=Math.floor(x/S),b0=Math.floor(y/S);for(let b=b0-n;b<=b0+n;b++)for(let a=a0-n;a<=a0+n;a++)if(at(a,b)){const dx=x-Math.max(a*S,Math.min(a*S+S,x)),dy=y-Math.max(b*S,Math.min(b*S+S,y));m=Math.max(m,r-Math.hypot(dx,dy))}return m};
  for(let i=0;i<w.top;i++)if(w.on[i]){cells++;if(B.inWall(w.wx[i],w.wy[i]))bad('cell inside a wall',w.t);if(over(w.wx[i],w.wy[i],B.RC)>.3)deep++}
  for(const g of w.g){gz++;if(B.inWall(g.x,g.y))bad('grazer inside a wall',w.t);if(over(g.x,g.y,B.GR)>.5)gdeep++}
  for(const b of w.B){if(b.c[0]<0)bad('no core');let n=0;for(const i of b.c)if(i>=0){n++;if(w.own[i]!==b)bad('owner')}if(n!==b.n)bad('count');if(!(b.E>=-1e-6))bad('energy')}}
{ // drawing and erasing
 set({});B.setWalls(null);const w=new B.World(1);w.draw(20,20,60,20,2,1);let n=0;for(const v of B.WG)n+=v;if(n!==2*20+4&&Math.abs(n-42)>6)bad('brush size',n);for(let x=20;x<60;x+=.5)if(!B.inWall(x,20))bad('gap in a line');w.draw(20,20,60,20,4,0);for(const v of B.WG)if(v)bad('erase left some');
 w.draw(98,50,104,50,2,1);if(!B.inWall(1,50))bad('does not wrap');B.P.WRAP=0;w.step();B.setWalls(null);w.draw(98,50,104,50,2,1);if(B.inWall(1,50))bad('wraps with closed edges')}
{ // a sealed room: a dish cut in two. Life starts on one side and never reaches the other
 for(const WRAP of[0,1]){set({WRAP});B.setWalls(null);const w=new B.World(4);w.draw(0,30,100,30,2,1);w.draw(0,110,100,110,2,1);let out=0;for(let i=0;i<30000;i++){w.step();if(i%10===0)for(let k=0;k<w.top;k++)if(w.on[k]&&(w.wy[k]<30||w.wy[k]>110))out++;if(i%50===0)check(w)}if(out)bad('got out of a sealed room',out);console.log('sealed room, wrap',WRAP,'bodies',w.B.length,'avg',w.stats().avg.toFixed(1),'escaped cells',out)}}
{ // scribbling while it runs, with fast swimmers and strong pushes
 for(const o of[{},{WRAP:0},{VMAX:2,GSPD:1.5,GRAZ:30},{SIZE:200,BODIES:300,MU:.1}]){set(o);B.setWalls(null);const w=new B.World(9);let a=5;const R=()=>{a=(a*48271)%2147483647;return a/2147483647};let x=50,y=75,ate=0;
  for(let i=0;i<12000&&w.n;i++){w.step();if(i>1500&&i%15===0){const X=x+(R()-.5)*24,Y=y+(R()-.5)*24;w.draw(x,y,X,Y,R()<.5?2:4,R()<.42?1:0);x=((X%B.SX)+B.SX)%B.SX;y=((Y%B.SY)+B.SY)%B.SY}if(i%5===0)check(w)}let q=0;for(const v of B.WG)q+=v;console.log('scribble',JSON.stringify(o),'bodies',w.B.length,'cells',w.n,'grazers',w.g.length,'wall',(100*q/B.WG.length).toFixed(0)+'%')}}
{ // narrow gaps: a grazer cannot fit, a cell can
 set({GRAZ:0,MU:0,MUMIN:0});B.setWalls(null);const w=new B.World(3);w.draw(0,40,100,40,2,1);w.draw(0,100,100,100,2,1);w.draw(50,36,50,44,2,0);w.setGraz=()=>{};w.g=[{x:50,y:60,a:0,full:0,off:0,jam:0}];let through=0;for(let i=0;i<20000;i++){w.step();if(w.g[0].y<38||w.g[0].y>102)through++}if(through)bad('grazer through a narrow gap',through);console.log('grazer passed a 4-wide gap',through,'times')}
{ // every room gets grazers for its own food, and an open dish is one room
 set({BODIES:75,WRAP:0});B.setWalls(null);const w=new B.World(6);for(let i=0;i<3000;i++)w.step();w.draw(-5,75,105,75,2,1);let off=0,n=0;for(let i=0;i<4000;i++){w.step();if(w.t%50===1){let c=[0,0],g=[0,0];for(let k=0;k<w.top;k++)if(w.on[k])c[w.wy[k]>75?1:0]++;for(const q of w.g)g[q.y>75?1:0]++;for(const k of[0,1]){n++;if(Math.abs(g[k]-B.P.GRAZ*c[k]/1000)>2)off++}}}if(off>n*.05)bad('grazers do not match the food in a room',off+'/'+n)}
{ // all wall, then a new dish
 set({});B.setWalls(new Uint8Array(1e5).fill(1));const w=new B.World(2);for(let i=0;i<100;i++)w.step();if(w.n)bad('life inside rock');B.setWalls(null);const v=new B.World(2);v.draw(50,75,50,75,6,1);for(let i=0;i<5;i++)v.step();const u=new B.World(2);if(!u.n)bad('no start beside a wall');for(let i=0;i<500;i++)u.step();check(u);
 set({SIZE:200});const z=new B.World(2);if(!B.inWall(100,150))bad('walls not kept in a bigger dish')}
{ // the built-in mazes: one connected room, the right share, and a start in open water
 for(const share of[.5,.75])for(let k=0;k<6;k++){set({SIZE:300,BODIES:200});B.setSize(300);B.maze(share);const X=B.WX,Y=B.WY,G=B.WG,q=[0],seen=new Uint8Array(X*Y);seen[0]=1;let n=1,open=0;for(const v of G)if(!v)open++;while(q.length){const i=q.pop(),x=i%X;for(const[j,ok]of[[i+1,x<X-1],[i-1,x>0],[i+X,1],[i-X,1]])if(ok&&j>=0&&j<X*Y&&!G[j]&&!seen[j]){seen[j]=1;n++;q.push(j)}}
  if(n!==open)bad('maze not connected',n+'/'+open);const top=G.indexOf(1)/X|0;if(Math.abs((Y-top)/Y-share)>.02)bad('maze share',(Y-top)/Y);const w=new B.World(k);if(!w.n||w.B[0].y>top*2)bad('start inside the maze');for(let i=0;i<300;i++)w.step();check(w)}B.setWalls(null)}
console.log('cells pressed over .3 into a wall',(100*deep/cells).toFixed(3)+'%','grazers over .5',(100*gdeep/gz).toFixed(2)+'%');
console.log('WALL ERRORS',err);
