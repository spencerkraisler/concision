var BD=(function(){
// Life cycle: a loose germ cell settles and becomes the core of a new body. The body grows from its DNA, a plan that says where each cell goes
// and what it does, and grows new germ cells at the tips of its limbs. With enough energy and room, a germ cell splits off and drifts away.
const P={SIZE:200,HSTEP:30,WRAP:1,GRAZ:12,LIGHT:0.12,UPK:0.015,SWIM:8,HARD:0.9,BITE:5,MOUTH:1.6,SMELL:14,SEE:18,SULK:25,GSPD:1,MU:0.02,MUMIN:0.005,DRIFT:0.2,PUSH:0.45,VMAX:1,ROOM:6,MEAT:0.7,CHEW:5,KIN:0.1,GERM:12,LIFE:2000,BODIES:200,AGECOST:0.5};
const RC=0.9,SP=1.75,GR=3.4;   // cell radius, spacing between joined cells, grazer radius
let SX=0,SY=0,HX2=0,HY2=0,NX=0,NY=0,HS=0,CX=0,CY=0,MAX=0,NB=null,WC=null,WR0=null;   // dish width, height and their halves; search grid columns, rows, smallest box side, box size; room for cells; neighbor table
// P.SIZE is the dish width; the height is one and a half times that. Boxes are a little wider than one cell, so touching cells are always in neighboring boxes.
function setSize(w){SX=w;SY=w*1.5;HX2=SX/2;HY2=SY/2;NX=Math.floor(SX/2.42);NY=Math.floor(SY/2.42);CX=SX/NX;CY=SY/NY;HS=Math.min(CX,CY);MAX=Math.ceil(SX*SY/3);NB=new Int32Array(NX*NY*4);WC=Int32Array.from({length:3*NX},(_,i)=>i%NX);WR0=Int32Array.from({length:3*NY},(_,i)=>i%NY*NX);   // WC and WR0 wrap a column or a row without dividing
  
  for(let b=0;b<NY;b++)for(let a=0;a<NX;a++){const h=(b*NX+a)*4,e=(a+1)%NX,o=(a+NX-1)%NX,d=(b+1)%NY*NX;NB[h]=b*NX+e;NB[h+1]=d+o;NB[h+2]=d+a;NB[h+3]=d+e}sizeWalls()}
// Walls drawn by hand live on their own grid of squares, WS wide. WN is how many squares are walls, and WF marks every square within two of one,
// so anything out in the open can skip the wall checks. wallV goes up with every change.
const WS=2;let WX=0,WY=0,WG=null,WF=null,WR=null,rooms=1,WN=0,wallV=0,PX=0,PY=0;
// a dish of another size keeps its walls, centered, and loses the ones that no longer fit
function sizeWalls(){const a=Math.round(SX/WS),b=Math.round(SY/WS);if(a===WX&&b===WY)return;const old=WG,ox=WX,oy=WY;WX=a;WY=b;WG=new Uint8Array(a*b);WF=new Uint8Array(a*b);if(old&&WN){const u=(a-ox)>>1,v=(b-oy)>>1;for(let y=0;y<oy;y++)for(let x=0;x<ox;x++)if(old[y*ox+x]&&x+u>=0&&x+u<a&&y+v>=0&&y+v<b)WG[(y+v)*a+x+u]=1}flagWalls()}
function flagWalls(){WN=0;WF.fill(0);const w=P.WRAP;for(let y=0;y<WY;y++)for(let x=0;x<WX;x++)if(WG[y*WX+x]){WN++;for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){let a=x+u,b=y+v;if(w){a=(a+WX)%WX;b=(b+WY)%WY}else if(a<0||b<0||a>=WX||b>=WY)continue;WF[b*WX+a]=1}}wallV++;findRooms()}
// WR numbers the rooms that walls cut the dish into, from 0; a wall square has none (-1)
function findRooms(){rooms=1;if(!WN)return;if(!WR||WR.length!==WG.length)WR=new Int32Array(WG.length);WR.fill(-1);rooms=0;const w=P.WRAP,q=[];for(let s=0;s<WG.length;s++){if(WG[s]||WR[s]>=0)continue;WR[s]=rooms;q.push(s);
    while(q.length){const i=q.pop(),x=i%WX,y=(i-x)/WX;for(let k=0;k<4;k++){let a=x+(k===0?1:k===1?-1:0),b=y+(k===2?1:k===3?-1:0);if(w){a=(a+WX)%WX;b=(b+WY)%WY}else if(a<0||b<0||a>=WX||b>=WY)continue;const j=b*WX+a;if(!WG[j]&&WR[j]<0){WR[j]=rooms;q.push(j)}}}rooms++}}
const room=(x,y)=>WR[Math.min(WY-1,(wrY(y)/WS)|0)*WX+Math.min(WX-1,(wrX(x)/WS)|0)];
const setWalls=s=>{WG.fill(0);if(s)WG.set(s.subarray(0,WG.length));flagWalls()};
// draw (on = 1) or erase (on = 0) along a line: every square whose middle is within r of it
function brush(x0,y0,x1,y1,r,on){const dx=x1-x0,dy=y1-y0,L=dx*dx+dy*dy;let ch=false;for(let b=Math.floor((Math.min(y0,y1)-r)/WS);b<=(Math.max(y0,y1)+r)/WS;b++)for(let a=Math.floor((Math.min(x0,x1)-r)/WS);a<=(Math.max(x0,x1)+r)/WS;a++){
    const X=(a+.5)*WS-x0,Y=(b+.5)*WS-y0,t=L?Math.max(0,Math.min(1,(X*dx+Y*dy)/L)):0,u=X-t*dx,v=Y-t*dy;if(u*u+v*v>r*r)continue;let c=a,d=b;if(P.WRAP){c=((a%WX)+WX)%WX;d=((b%WY)+WY)%WY}else if(a<0||b<0||a>=WX||b>=WY)continue;if(WG[d*WX+c]!==on){WG[d*WX+c]=on;ch=true}}if(ch)flagWalls();return ch}
// Fill the bottom `share` of the dish with a random maze and leave the rest open. Corridors are 8 squares wide (16 units, about two grazers) and walls are 2.
// It is carved by a random walk that backs up when stuck, so every part can be reached. A few extra gaps make loops, and four doors lead in from the open water.
function maze(share,rnd=Math.random){const T=2,S=8+T,nx=Math.floor((WX-T)/S),ny=Math.round((WY*share-T)/S),x0=(WX-nx*S-T)>>1,y0=WY-ny*S-T,g=new Uint8Array(WX*WY),ri=n=>Math.floor(rnd()*n);
  for(let y=y0;y<WY;y++)for(let x=0;x<WX;x++)if((y-y0)%S<T||x<x0+T||x>=x0+nx*S||(x-x0)%S<T)g[y*WX+x]=1;
  const gap=(i,j,down)=>{for(let k=T;k<S;k++)for(let q=0;q<T;q++)g[(y0+j*S+(down?S+q:k))*WX+x0+i*S+(down?k:S+q)]=0},seen=new Uint8Array(nx*ny),path=[[ri(nx),ri(ny)]];seen[path[0][1]*nx+path[0][0]]=1;
  while(path.length){const[i,j]=path[path.length-1],o=[[1,0],[-1,0],[0,1],[0,-1]].filter(([u,v])=>i+u>=0&&j+v>=0&&i+u<nx&&j+v<ny&&!seen[(j+v)*nx+i+u]);if(!o.length){path.pop();continue}
    const[u,v]=o[ri(o.length)];gap(Math.min(i,i+u),Math.min(j,j+v),v!==0);seen[(j+v)*nx+i+u]=1;path.push([i+u,j+v])}
  for(let k=0;k<nx*ny*.12;k++)gap(ri(nx-1),ri(ny-1),rnd()<.5);
  for(let d=0;d<4;d++)gap(Math.floor((d+.5)*nx/4),-1,true);setWalls(g)}
// is this square a wall? Is this point inside one?
const sq=(G,a,b)=>{if(P.WRAP){if(a<0)a+=WX;else if(a>=WX)a-=WX;if(b<0)b+=WY;else if(b>=WY)b-=WY}return a>=0&&b>=0&&a<WX&&b<WY&&G[b*WX+a]===1};
const inWall=(x,y)=>sq(WG,Math.floor(wrX(x)/WS),Math.floor(wrY(y)/WS)),nearWall=(x,y)=>WF[((y/WS)|0)*WX+((x/WS)|0)]===1;
// Push a circle of radius r out of the walls it overlaps. The push is left in PX and PY; the answer is whether there was one.
// Flat sides go first, so a circle slides smoothly along a row of squares instead of catching on their corners.
function push(x,y,r){const X=x,Y=y;for(let side=1;side>=0;side--)for(let b=Math.floor((y-r)/WS);b<=(y+r)/WS;b++)for(let a=Math.floor((x-r)/WS);a<=(x+r)/WS;a++){if(!sq(WG,a,b))continue;
    const dx=x-Math.max(a*WS,Math.min(a*WS+WS,x)),dy=y-Math.max(b*WS,Math.min(b*WS+WS,y)),d2=dx*dx+dy*dy;if(d2>=r*r||(dx===0||dy===0?1:0)!==side)continue;
    if(d2<1e-12){const u=x-(a+.5)*WS,v=y-(b+.5)*WS;if(Math.abs(u)>Math.abs(v))x+=u<0?-r:r;else y+=v<0?-r:r;continue}                  // exactly on the face of a wall
    const d=Math.sqrt(d2),f=(r-d)/d;x+=f*dx;y+=f*dy}PX=x-X;PY=y-Y;return PX!==0||PY!==0}
const onWall=(x,y,r)=>inWall(x,y)||push(wrX(x),wrY(y),r);
// can you see from (x, y) to (x + dx, y + dy), or is a wall in the way?
const clear=(x,y,dx,dy)=>{const n=Math.ceil(Math.sqrt(dx*dx+dy*dy)/.9);for(let k=1;k<n;k++)if(inWall(x+dx*k/n,y+dy*k/n))return false;return true};
let OX=new Float64Array(64),OY=new Float64Array(64);   // where a body's cells were before a move
// With P.WRAP on, the edges join up: wrX and wrY bring a position back inside, miX and miY give the shortest way round.
// With it off, the edges are walls: positions stop at the edge and distances are plain.
const wrX=v=>{if(P.WRAP){while(v<0)v+=SX;while(v>=SX)v-=SX;return v}return v<0?0:v>=SX?SX-1e-6:v},wrY=v=>{if(P.WRAP){while(v<0)v+=SY;while(v>=SY)v-=SY;return v}return v<0?0:v>=SY?SY-1e-6:v};
const miX=d=>P.WRAP?d-SX*Math.round(d/SX):d,miY=d=>P.WRAP?d-SY*Math.round(d/SY):d;
setSize(P.SIZE);
// the same for two positions already inside, which is most of the work, so it is kept cheap
const nX=d=>P.WRAP?(d>HX2?d-SX:d<-HX2?d+SX:d):d,nY=d=>P.WRAP?(d>HY2?d-SY:d<-HY2?d+SY:d):d;
const col=X=>{const a=(X/CX)|0;return a>=NX?NX-1:a},row=Y=>{const b=(Y/CY)|0;return b>=NY?NY-1:b};
// true if a cell centered at (x, y) would stick through a wall; grazers are kept their own radius away from walls
const outside=(x,y)=>!P.WRAP&&(x<RC-.01||y<RC-.01||x>SX-RC+.01||y>SY-RC+.01),gX=v=>P.WRAP?wrX(v):Math.min(SX-GR,Math.max(GR,v)),gY=v=>P.WRAP?wrY(v):Math.min(SY-GR,Math.max(GR,v));
const germCost=T=>P.GERM+P.AGECOST*T/1000;                                // energy to grow a germ cell whose body can live T ticks: longer lives cost more up front
const COST=1;                                                                 // energy to build any other cell
// The first organism: a core, one arm of leaves, and a germ cell at its tip. The arm is just long enough to store the price of a germ cell, plus one leaf to spare.
const start=()=>JSON.stringify([0,2,[['L',Math.max(2,Math.ceil((germCost(P.LIFE)-.9)/2)),1,-1,1,0],['G',1,1,0,1,0]],P.LIFE,P.KIN]);
const BUSY=12;                                                               // ticks of full updates after anything touches or changes a body
const DRIFT=.6;                                                              // distance a loose germ cell drifts per tick
const TR='LSFEMG',NAME={C:'core',G:'germ cell',L:'leaf',S:'shell',F:'swimmer',E:'eye',M:'mouth'};
const HX=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
function rng(seed){let a=seed>>>0;return function(){a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
// DNA is JSON: [early, pack, genes, life, kin].
//   early while other parts are still missing, the chance that the body works on a germ cell next instead of a body part (0 to 1)
//   pack  energy a germ cell takes along when it splits off
//   genes each builds one limb: [job, run, pace, parent, spot, side]. Grow `run` cells of `job` in a straight line, one every `pace` beats,
//         starting from cell number `spot` of the limb built by gene `parent` (-1 is the core), turned `side` sixths of a circle.
//   life  the whole organism dies at this age, in ticks
//   kin   how different another body's DNA may be (0 to 1) and still be spared by this body's mouths; below 0 it spares no one, not even exact copies
// A parent always comes earlier in the list. There is no limit on size, and nothing makes a body symmetric.
// A germ gene builds one germ cell at the tip of its parent limb. Germ cells are placed after everything else, so they are always the end of a
// branch: on side `side` of the tip, or the nearest free side if that one is taken. Nothing grows from a germ cell.
function grow(d){const D=JSON.parse(d);if(D.length<5)D.push(P.KIN);const G=D[2],cells=[{q:0,r:0,t:'C',g:-1,at:0,n:[]}],at=new Map([['0,0',0]]),use=new Uint8Array(G.length),kids=G.map(()=>[]);
  // limbs wait in a list ordered by time, so faster genes win contested spots
  const Q=[];let id=0;const add=(t,g,q,r,dir,k)=>{const e=[t+G[g][2],id++,g,q,r,dir,k];let i=Q.length;Q.push(e);while(i>0){const h=(i-1)>>1;if(Q[h][0]<e[0]||(Q[h][0]===e[0]&&Q[h][1]<e[1]))break;Q[i]=Q[h];i=h}Q[i]=e};
  const pop=()=>{const o=Q[0],e=Q.pop(),n=Q.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&(Q[c+1][0]<Q[c][0]||(Q[c+1][0]===Q[c][0]&&Q[c+1][1]<Q[c][1])))c++;if(e[0]<Q[c][0]||(e[0]===Q[c][0]&&e[1]<Q[c][1]))break;Q[i]=Q[c];i=c}Q[i]=e}return o};
  const tip=new Map([[-1,[0,0,0,0]]]);
  G.forEach((g,i)=>{if(g[0]==='G')return;if(g[3]<0)add(0,i,0,0,g[5],1);else kids[g[3]].push(i)});
  while(Q.length){const [t,,g,q0,r0,dir,k]=pop(),q=q0+HX[dir][0],r=r0+HX[dir][1],key=q+','+r;if(at.has(key))continue;at.set(key,cells.length);cells.push({q,r,t:G[g][0],g,at:t,n:[]});use[g]=1;tip.set(g,[q,r,dir,t]);
    if(k<G[g][1])add(t,g,q,r,dir,k+1);for(const c of kids[g])if(Math.min(G[c][4],G[g][1])===k)add(t,c,q,r,(dir+G[c][5])%6,1)}
  cells.body=cells.length;G.forEach((g,i)=>{const o=g[0]==='G'&&tip.get(g[3]);if(o)for(const s of[0,1,5,2,4,3]){const h=HX[(o[2]+g[5]+s)%6],q=o[0]+h[0],r=o[1]+h[1],key=q+','+r;if(at.has(key))continue;at.set(key,cells.length);cells.push({q,r,t:'G',g:i,at:o[3]+1,n:[]});use[i]=1;break}});
  cells.forEach(p=>{p.x=SP*(p.q+p.r/2);p.y=SP*p.r*0.8660254;for(const h of HX){const j=at.get((p.q+h[0])+','+(p.r+h[1]));if(j!=null)p.n.push(j)}});cells.use=use;cells.D=D;cells.id=++plans.ids;
  cells.X=Float32Array.from(cells,p=>p.x);cells.Y=Float32Array.from(cells,p=>p.y);cells.T=Uint8Array.from(cells,p=>CODE[p.t]);cells.genes=flat(D);return cells}
const CODE={C:0,L:1,S:2,F:3,E:4,M:5,G:6};const plans=new Map();plans.ids=0;function plan(d){let p=plans.get(d);if(!p){if(plans.size>6000)plans.clear();plans.set(d,p=grow(d))}return p}
function World(seed,dna){setSize(P.SIZE);this.rnd=rng(seed==null?Math.random()*4294967296:seed);const f=()=>new Float32Array(MAX);
  this.x=f();this.y=f();this.fx=f();this.fy=f();this.wx=f();this.wy=f();            // position, push, and position brought back inside the dish
  this.on=new Uint8Array(MAX);this.ty=new Uint8Array(MAX);this.oid=new Int32Array(MAX);this.own=new Array(MAX).fill(null);this.part=new Int32Array(MAX);this.cd=new Int32Array(MAX);this.eats=0;this.kinGap=new Map();   // alive, cell type, body id, body, place in its plan
  this.next=new Int32Array(MAX);this.free=[];for(let i=MAX-1;i>=0;i--)this.free.push(i);this.top=0;
  this.head=new Int32Array(NX*NY).fill(-1);this.sole=new Int32Array(NX*NY);   // sole: the one body in a box, or -1 if several share it
  this.used=[];this.gap=new Float64Array(256);this.B=[];this.g=[];this.fresh=[];this.dn=this.ds=this.div=0;this.t=0;this.n=0;this.ids=0;this.births=0;this.splits=0;this.aged=0;this.bitten=0;this.starved=0;this.shedN=0;this.regrown=0;this.hist=[];this.every=100;
  this.air=[];{const s=this.open(SX/2,SY/2);if(s)this.egg(dna||start(),s[0],s[1],null)}this.setGraz();this.record()}
const W=World.prototype,TURN=[0,.65,-.65,1.3,-1.3],TC=TURN.map(Math.cos),TS=TURN.map(Math.sin);
// A start near (x, y), in the most open water there is: 35 clear of every wall if it can, else less.
// far[i] is the distance from square i to the nearest wall, spread outward in two sweeps (accurate to about 8%).
W.open=function(x,y){if(!WN)return[x,y];const far=new Float32Array(WX*WY).fill(1e9),R2=Math.SQRT2;for(let i=0;i<far.length;i++)if(WG[i])far[i]=0;
  const at=(a,b,c,i)=>{if(a>=0&&b>=0&&a<WX&&b<WY){const v=far[b*WX+a]+c;if(v<far[i])far[i]=v}};
  for(let b=0;b<WY;b++)for(let a=0;a<WX;a++){const i=b*WX+a;at(a-1,b,1,i);at(a,b-1,1,i);at(a-1,b-1,R2,i);at(a+1,b-1,R2,i)}
  for(let b=WY-1;b>=0;b--)for(let a=WX-1;a>=0;a--){const i=b*WX+a;at(a+1,b,1,i);at(a,b+1,1,i);at(a+1,b+1,R2,i);at(a-1,b+1,R2,i)}
  for(const m of[35,20,10,5,2]){let best=null,d=1e18;for(let b=1;b<WY-1;b++)for(let a=1;a<WX-1;a++){if(far[b*WX+a]*WS<m+1)continue;const u=(a+.5)*WS,v=(b+.5)*WS,q=(u-x)**2+(v-y)**2;if(q<d){d=q;best=[u,v]}}if(best)return best}return null};
// Draw or erase a stretch of wall. Cells caught under a new wall are crushed, and a grazer is pushed out or, if it doesn't fit, removed.
W.draw=function(x0,y0,x1,y1,r,on){if(!brush(x0,y0,x1,y1,r,on))return false;this.squash();return true};
W.squash=function(){const m=[];for(const b of this.B)b.busy=this.t+BUSY;if(!WN)return;for(let i=0;i<this.top;i++)if(this.on[i]&&inWall(this.wx[i],this.wy[i]))m.push(i,this.own[i]);
  for(let k=0;k<m.length;k+=2)if(this.on[m[k]]&&this.own[m[k]]===m[k+1])this.hit(m[k]);this.B=this.B.filter(b=>!b.dead);this.air=this.air.filter(b=>!b.dead);
  this.g=this.g.filter(g=>{if(inWall(g.x,g.y))return false;gOut(g);gOut(g);return !onWall(g.x,g.y,GR-.4)})};
const gOut=g=>{if(!push(g.x,g.y,GR))return false;const u=PX,v=PY;if(inWall(g.x+u,g.y+v))return false;g.x=gX(g.x+u);g.y=gY(g.y+v);PX=u;PY=v;return true};
// After a body has moved: keep it out of the walls. First the whole body shifts back, so it keeps its shape; then each cell that is still caught
// is stopped on its own. No cell ever crosses a wall, because one that would end up inside or beyond it goes back to where it was.
W.hold=function(b,n){const {x,y,wx,wy}=this,sl=b.sl;let x0=0,x1=0,y0=0,y1=0;
  for(let q=0;q<n;q++){const i=sl[q];let u,v;if(inWall(x[i],y[i])){u=OX[q]-x[i];v=OY[q]-y[i]}else if(push(x[i],y[i],RC)){u=PX;v=PY}else continue;if(u<x0)x0=u;if(u>x1)x1=u;if(v<y0)y0=v;if(v>y1)y1=v}
  const sx=x0+x1,sy=y0+y1;for(let q=0;q<n;q++){const i=sl[q],a=OX[q],c=OY[q],bad=(u,v)=>inWall(u,v)||(Math.abs(u-a)+Math.abs(v-c)>1&&!clear(a,c,u-a,v-c));let u=x[i]+sx,v=y[i]+sy;
    if(bad(u,v)){if(!bad(u,c))v=c;else if(!bad(a,v))u=a;else{u=a;v=c}}if(push(u,v,RC)){const h=u+PX,k=v+PY;if(bad(h,k)){u=a;v=c}else{u=h;v=k}}
    if(!P.WRAP){u=Math.min(SX-RC,Math.max(RC,u));v=Math.min(SY-RC,Math.max(RC,v))}x[i]=u;y[i]=v;wx[i]=wrX(u);wy[i]=wrY(v)}};
// true if (x, y) is through a wall, or anything is within m of it: a grazer, or a cell of a body other than `own`
W.taken=function(x,y,m,own){if(outside(x,y)||(WN&&onWall(x,y,RC-.05)))return true;x=wrX(x);y=wrY(y);const {wx,wy,on,oid,head,next}=this,n=Math.ceil(m/HS),a0=col(x)+NX,b0=row(y)+NY,m2=m*m,me=own?own.id:0;
  for(let r=0;r<=n;r++)for(let b=-r;b<=r;b++){const l=WR0[b0+b],s=b===-r||b===r?1:2*r;for(let a=-r;a<=r;a+=s||1)for(let i=head[l+WC[a0+a]];i>=0;i=next[i])if(on[i]&&oid[i]!==me){const dx=nX(wx[i]-x),dy=nY(wy[i]-y);if(dx*dx+dy*dy<m2)return true}}
  const f=this.fresh;for(let i=0;i<f.length;i+=3)if((f[i+2]!==own||!own)&&miX(f[i]-x)**2+miY(f[i+1]-y)**2<m2)return true;
  if(!own)for(const b of this.air)if(!b.dead&&b.air>0&&miX(b.tx-x)**2+miY(b.ty-y)**2<m2)return true;                                             // someone is about to land here
  for(const g of this.g){const dx=nX(g.x-x),dy=nY(g.y-y);if(dx*dx+dy*dy<(GR+RC)*(GR+RC))return true}return false};
// (Where there are walls it may leave at a wider angle, so a limb that points at a wall can still breed.)
// Try to split off germ cell k: it needs a clear landing spot, P.ROOM away from everything, and a clear path straight out from the body.
W.split=function(b,k){const pl=b.plan,ux=pl.X[k],uy=pl.Y[k];let ox=0,oy=0;for(const j of pl[k].n)if(b.c[j]>=0){ox+=ux-pl.X[j];oy+=uy-pl.Y[j]}const l=Math.sqrt(ox*ox+oy*oy);if(l<.1)return false;   // boxed in on all sides
  const i=b.c[k],X0=this.x[i],Y0=this.y[i],turn=(this.rnd()-.5)*(WN?3:1.6),a=Math.atan2(b.Q*ox+b.C*oy,b.C*ox-b.Q*oy)+turn,c=Math.cos(a),s=Math.sin(a),far=P.ROOM+1+this.rnd()*8,X=X0+far*c,Y=Y0+far*s;
  if(this.taken(X,Y,P.ROOM,null))return false;for(const j of b.sl.subarray(0,b.n))if(j!==i&&(this.x[j]-X0)*c+(this.y[j]-Y0)*s>0&&Math.abs((this.y[j]-Y0)*c-(this.x[j]-X0)*s)<1.7)return false;
  for(let d=2;d<far-P.ROOM+1.8;d+=1.8)if(this.taken(X0+d*c,Y0+d*s,1.8,b))return false;
  if(WN)for(let d=.9;d<far;d+=.9)if(onWall(X0+d*c,Y0+d*s,RC-.05))return false;
  this.lose(i);this.tally(b);b.egg=0;b.goal=-1;b.rec.kids++;if(b.rec.par)b.rec.par.gk++;const o=this.egg(this.mutate(b.dna,b.mu),wrX(X0),wrY(Y0),b);o.air=Math.ceil(far/DRIFT);o.ux=c*far/o.air;o.uy=s*far/o.air;o.tx=wrX(X);o.ty=wrY(Y);this.air.push(o);this.splits++;return true};
// Collect every cell of another body that this one could run into within one move of length v, as pairs of offsets. Usually there are none.
W.scan=function(b,v){const {wx,wy,on,oid,head,next,sole}=this,rim=b.rim,E=b.edge,me=b.id|0,m=v+1.77,m2=m*m,ix=1/CX,iy=1/CY,nx=NX,ny=NY,cols=WC,rows=WR0;let G=this.gap,n=0;
  for(let z=0;z<E;z++){const i=rim[z],X=wx[i],Y=wy[i],a0=((X-m)*ix+nx)|0,a1=((X+m)*ix+nx)|0,b0=((Y-m)*iy+ny)|0,b1=((Y+m)*iy+ny)|0;
    for(let q=b0;q<=b1;q++){const l=rows[q];for(let u=a0;u<=a1;u++){const h=l+cols[u];let j=head[h];if(j<0||sole[h]===me)continue;
      for(;j>=0;j=next[j]){if(oid[j]===me||!on[j])continue;const dx=nX(wx[j]-X),dy=nY(wy[j]-Y),d=dx*dx+dy*dy;if(d<m2){if(n+3>G.length){const t=new Float64Array(G.length*2);t.set(G);this.gap=G=t}G[n++]=dx;G[n++]=dy;G[n++]=d}}}}}
  return n};
// true if moving by (dx, dy) would bring a cell up against a wall, or closer than touching to something found by scan
W.blocked=function(b,n,dx,dy){const G=this.gap;for(let k=0;k<n;k+=3){const u=G[k]-dx,v=G[k+1]-dy,q=u*u+v*v;if(q<3.1&&q<G[k+2])return true}
  if(!P.WRAP)for(const i of b.c)if(i>=0&&outside(this.x[i]+dx,this.y[i]+dy))return true;
  if(b.wall)for(const i of b.c)if(i>=0&&onWall(this.x[i]+dx,this.y[i]+dy,RC*.8))return true;return false};
W.gauss=function(){if(this.spare!=null){const s=this.spare;this.spare=null;return s}let u=0;while(!u)u=this.rnd();const r=Math.sqrt(-2*Math.log(u)),a=6.283185307*this.rnd();this.spare=r*Math.sin(a);return r*Math.cos(a)};   // these come in pairs, so keep the second for next time
// Grazers come and go with their food: P.GRAZ of them for every 1,000 cells, counted room by room, because walls keep them in.
// A new one arrives at a random spot in open water, not in a tight corridor, so it has to walk into a maze. One that has caught nothing for HUNGRY ticks leaves.
const HUNGRY=1500;
W.setGraz=function(){const many=WN&&rooms>1,n=new Int32Array(many?rooms:1),at=many?room:()=>0,G=[],rnd=this.rnd;for(let i=0;i<this.top;i++)if(this.on[i]){const k=at(this.wx[i],this.wy[i]);if(k>=0)n[k]++}
  const left=Array.from(n,v=>Math.round(P.GRAZ*v/1000));for(const g of this.g){const k=at(g.x,g.y);if(k>=0&&left[k]>0&&this.t-g.fed<HUNGRY){left[k]--;G.push(g)}}
  let need=left.reduce((s,v)=>s+v,0);const tries=need*40;this.g=G;for(let z=0;z<tries&&need>0;z++){const x=rnd()*SX,y=rnd()*SY,k=at(x,y);if(!(left[k]>0))continue;
    if(outside(x,y))continue;const X=gX(x),Y=gY(y);if(this.near(X,Y)||(WN&&(onWall(X,Y,10)||at(X,Y)!==k)))continue;G.push({x:X,y:Y,a:rnd()*6.2832,full:0,off:0,jam:0,fed:this.t});left[k]--;need--}};
W.near=function(X,Y){return this.taken(X,Y,GR+RC,null)};
// Copy DNA with mistakes. mu is the parent's own mutation chance. Every gene, the germ's included, is changed with chance mu.
// After each gene a new one is added with chance mu, and each gene is deleted with chance mu.
// Once per birth, with chance mu, a whole string of neighboring genes is copied and attached somewhere else.
W.mutate=function(d,mu){const r=this.rnd,ri=n=>Math.floor(r()*n),hit=()=>r()<mu,n0=JSON.parse(d)[2].length,spot=(G,q)=>q<0?1:1+ri(G[q][1]),host=(G,n)=>{let q,k=0;do q=ri(n+1)-1;while(q>=0&&G[q][0]==='G'&&k++<20);return q};let D=null;const E=()=>D||(D=JSON.parse(d));
  if(hit()){E();const z=r();if(z<.25)D[0]=+Math.min(1,Math.max(0,D[0]+.15*this.gauss())).toFixed(2);else if(z<.5)D[1]=+Math.min(20,Math.max(.6,D[1]*Math.exp(.2*this.gauss()))).toFixed(2);else if(z<.75)D[3]=Math.max(50,Math.round(D[3]*Math.exp(.3*this.gauss())));else D[4]=+Math.min(1,Math.max(-.1,D[4]+.08*this.gauss())).toFixed(2)}
  for(let i=0;i<n0;i++)if(hit())this.editGene(E()[2],i,host,spot);
  for(let i=n0-1;i>=0;i--)if(hit()){const G=E()[2];for(const g of G)if(g[3]>i)g[3]++;const q=host(G,i+1),j=TR[ri(TR.length)];G.splice(i+1,0,[j,j==='G'?1:1+ri(3),1,q,spot(G,q),ri(6)])}
  for(let i=(D?D[2].length:n0)-1;i>=0;i--)if(hit()&&E()[2].length>1){const G=D[2],f=G[i];G.splice(i,1);for(const g of G)if(g[3]===i){g[3]=f[3];g[4]=f[4]}else if(g[3]>i)g[3]--}    // limbs on a lost limb move to where it was attached
  if(hit()){const G=E()[2],i=ri(G.length),m=1+ri(G.length-i),e=i+m,copy=G.slice(i,e).map(g=>{const c=g.slice();if(c[3]>=i)c[3]+=m;else{c[3]=host(G,e);c[4]=spot(G,c[3]);c[5]=ri(6)}return c});
    for(const g of G)if(g[3]>=e)g[3]+=m;G.splice(e,0,...copy)}
  return D?JSON.stringify(D):d};
W.editGene=function(G,i,host,spot){const r=this.rnd,ri=n=>Math.floor(r()*n),g=G[i];let z=r();if(g[0]==='G'&&((z>=.25&&z<.63)||(z>=.83&&z<.92)))z=.7;   // a germ gene has no length, pace or spot, so it turns instead
  if(z<.25){g[0]=TR[ri(TR.length)];if(g[0]==='G')g[1]=1}                                                    // new job
  else if(z<.55)g[1]=Math.max(1,g[1]+(r()<.5?-1:1));                          // longer or shorter
  else if(z<.63)g[2]=Math.max(1,g[2]+(r()<.5?-1:1));                          // slower or faster
  else if(z<.83)g[5]=ri(6);                                                   // new direction
  else if(z<.92||!i)g[4]=spot(G,g[3]);                                         // new spot on the same limb
  else{g[3]=host(G,i);g[4]=spot(G,g[3])}};                       // moves to another limb
// Lineage color: a point on a sphere of colors, kept as a unit vector [x, y, z]. A child whose DNA changed takes one random step over the sphere:
// a direction with no preference, and a turn whose root mean square is P.HSTEP degrees. An exact copy keeps its parent's color.
// Every point of the sphere is alike for this walk, the poles included, because it never uses angles as coordinates.
W.hop=function(p){const g=[this.gauss(),this.gauss(),this.gauss()],r=g[0]*p[0]+g[1]*p[1]+g[2]*p[2],t=g.map((v,i)=>v-r*p[i]),l=Math.hypot(t[0],t[1],t[2])||1,a=l*P.HSTEP*Math.PI/180/Math.SQRT2,q=p.map((v,i)=>v*Math.cos(a)+t[i]/l*Math.sin(a)),m=Math.hypot(q[0],q[1],q[2]);return q.map(v=>v/m)};
const GREEN=[Math.cos(145*Math.PI/180),Math.sin(145*Math.PI/180),0];                                                  // where every dish starts
W.egg=function(d,x,y,mom){const p=plan(d),b={id:++this.ids,dna:d,plan:p,c:new Int32Array(p.length).fill(-1),n:0,E:p.D[1],egg:0,phi:this.rnd()*6.2832,x,y,gen:mom?mom.gen+1:0,mu:Math.min(.5,Math.max(P.MUMIN,mom?mom.mu*Math.exp(P.DRIFT*this.gauss()):P.MU)),mom:mom?mom.id:0,tint:!mom?GREEN:d===mom.dna?mom.tint:this.hop(mom.tint),age:0,rec:{kids:0,gk:0,par:mom?mom.rec:null},regrown:0,eats:0,born:this.t,wait:0,flee:0,inc:0,out:0,had:new Uint8Array(p.length),busy:this.t+BUSY,idle:0,again:0,dir:null,bent:0,wall:false,air:0,goal:-1,C:1,Q:0,dead:false};
  this.B.push(b);this.put(b,0,x,y);this.births++;return b};
W.put=function(b,k,x,y){if(!this.free.length)return false;const i=this.free.pop();if(i>=this.top)this.top=i+1;if(!P.WRAP){x=Math.min(SX-RC,Math.max(RC,x));y=Math.min(SY-RC,Math.max(RC,y))}this.x[i]=x;this.y[i]=y;this.wx[i]=wrX(x);this.wy[i]=wrY(y);this.fx[i]=this.fy[i]=0;this.on[i]=1;this.cd[i]=0;this.own[i]=b;this.oid[i]=b.id;this.ty[i]=b.plan.T[k];this.part[i]=k;b.c[k]=i;b.n++;this.n++;this.tally(b);return true};
// recount a body after it gains or loses a cell: how many of each type, where its middle is in the plan, and how far out it reaches
W.tally=function(b){const pl=b.plan,k5=b.k||(b.k=[0,0,0,0,0,0,0]);k5.fill(0);let X=0,Y=0,f=0;for(let k=0;k<b.c.length;k++)if(b.c[k]>=0){k5[pl.T[k]]++;X+=pl.X[k];Y+=pl.Y[k]}
  X/=b.n;Y/=b.n;for(let k=0;k<b.c.length;k++)if(b.c[k]>=0){const u=pl.X[k]-X,v=pl.Y[k]-Y;f=Math.max(f,u*u+v*v)}b.px=X;b.py=Y;
  if(!b.sl||b.sl.length<b.n){const m=Math.min(pl.length,b.n*2+4);b.sl=new Int32Array(m);b.sk=new Int32Array(m);b.rim=new Int32Array(m)}                   // slots of living cells, their places in the plan, and the slots on the outside
  let q=0,e=0;for(let k=0;k<b.c.length;k++)if(b.c[k]>=0){b.sl[q]=b.c[k];b.sk[q++]=k;let a=0;const nb=pl[k].n;for(let j=0;j<nb.length;j++)if(b.c[nb[j]]>=0)a++;if(a<6)b.rim[e++]=b.c[k]}b.edge=e;
  b.far=Math.sqrt(f);b.L=k5[1];b.F=k5[3];b.eye=k5[4]>0?1:0;b.busy=this.t+BUSY;b.again=0};
W.lose=function(i){this.on[i]=0;this.own[i].c[this.part[i]]=-1;this.own[i].n--;this.own[i]=null;this.n--;this.free.push(i)};
W.die=function(b){for(let k=0;k<b.c.length;k++)if(b.c[k]>=0)this.lose(b.c[k]);b.dead=true;b.died=this.t;b.rec.par=null};
// one cell is lost: no core, no body; parts no longer joined to the core drop off too
W.hit=function(i){const b=this.own[i],k=this.part[i];if(k===0){this.die(b);return}this.lose(i);this.trim(b)};
W.trim=function(b){const seen=new Uint8Array(b.c.length),q=[0];seen[0]=1;while(q.length)for(const j of b.plan[q.pop()].n)if(!seen[j]&&b.c[j]>=0){seen[j]=1;if(b.plan.T[j]!==6)q.push(j)}
  for(let j=0;j<seen.length;j++)if(b.c[j]>=0&&!seen[j])this.lose(b.c[j]);this.tally(b)};
// a starving body gives up its newest cell that isn't a leaf and that no other cell hangs from; failing that, its newest loose leaf
const cellCost=(pl,k)=>pl.T[k]===6?germCost(pl.D[3]):COST;
W.shed=function(b){const pl=b.plan,cut=k=>{const s=new Set([0]),q=[0];while(q.length)for(const j of pl[q.pop()].n)if(j!==k&&b.c[j]>=0&&!s.has(j)){s.add(j);if(pl.T[j]!==6)q.push(j)}return s.size<b.n-1};
  let pick=-1;for(let k=pl.length-1;k>0;k--)if(b.c[k]>=0&&!cut(k)){if(pl[k].t!=='L'){pick=k;break}if(pick<0)pick=k}
  this.lose(b.c[pick]);this.shedN++;this.tally(b);return .4*cellCost(pl,pick)};
W.step=function(){const {x,y,wx,wy,fx,fy,on,ty,oid,own,head,next,used,sole,cd}=this,rnd=this.rnd,T=this.top,t=this.t,WR=P.WRAP,reach=GR+RC;this.fresh.length=0;
  if(this.wrap!==WR){this.wrap=WR;flagWalls();for(let i=0;i<T;i++)if(on[i]){wx[i]=wrX(x[i]);wy[i]=wrY(y[i])}for(const b of this.B)b.busy=t+BUSY}      // the edges were switched: every body has to notice at once
  // sort cells into the search grid; only boxes used last time need clearing
  for(let k=0;k<used.length;k++)head[used[k]]=-1;used.length=0;
  for(let i=0;i<T;i++)if(on[i]){fx[i]=fy[i]=0;const h=row(wy[i])*NX+col(wx[i]),j=head[h];if(j<0){used.push(h);sole[h]=oid[i]}else if(sole[h]!==oid[i])sole[h]=-1;next[i]=j;head[h]=i}
  if(t%50===0)this.setGraz();
  // touching cells of different bodies push apart
  const R2=4*RC*RC,M2=2.2*2.2,near=[];
  // Most boxes hold cells of one body only, and two boxes of the same body need no check at all.
  for(let u=0;u<used.length;u++){const h=used[u],s=sole[h];for(let q=-1;q<4;q++){const e=q<0?h:NB[h*4+q];if(q<0?s!==-1:head[e]<0||(s!==-1&&sole[e]===s))continue;
    for(let i=head[h];i>=0;i=next[i]){const X=wx[i],Y=wy[i],me=oid[i];
      for(let j=q<0?next[i]:head[e];j>=0;j=next[j]){if(oid[j]===me)continue;let dx=wx[j]-X,dy=wy[j]-Y;if(WR){if(dx>HX2)dx-=SX;else if(dx<-HX2)dx+=SX;if(dy>HY2)dy-=SY;else if(dy<-HY2)dy+=SY}
        const d2=dx*dx+dy*dy;if(d2<M2){if(ty[i]===5&&cd[i]<=t)near.push(i,j);if(ty[j]===5&&cd[j]<=t)near.push(j,i)}if(d2>=R2)continue;const d=Math.sqrt(d2)||1e-3,f=P.PUSH*(2*RC-d)/d;fx[i]-=f*dx;fy[i]-=f*dy;fx[j]+=f*dx;fy[j]+=f*dy;own[i].busy=own[j].busy=t+BUSY}}}}
  // mouths: bite a touching cell of another body, unless that body is kin. The eater keeps part of the energy; the cell is gone, which also makes room.
  if(near.length){const s=2*Math.floor(rnd()*near.length/2);for(let q=0;q<near.length;q+=2){const k=(s+q)%near.length,m=near[k],v=near[k+1];if(cd[m]>t||!on[m]||!on[v])continue;const A=own[m],V=own[v];if(A===V||this.spares(A,V))continue;
      cd[m]=t+P.CHEW;if(ty[v]===2&&rnd()<P.HARD)continue;                       // a shell usually holds
      const eS=V.E/V.n,gS=V.egg/V.n;V.E-=eS;V.egg-=gS;A.E+=P.MEAT*(cellCost(V.plan,this.part[v])+eS+gS);this.hit(v);this.eats++;A.eats++;
      if(!V.dead&&V.F){const dx=miX(V.x-A.x),dy=miY(V.y-A.y),l=Math.sqrt(dx*dx+dy*dy)||1;V.dir=[dx/l,dy/l];V.flee=40}}}
  // grazers: roam, smell the nearest cell and turn toward it, bite when touching, then stop to chew.
  // A failed bite on a shell sends the grazer off for a while.
  const smell=P.SMELL+GR,rings=Math.min(Math.ceil(smell/HS),(NX-1)>>1);
  for(const g of this.g){g.x=gX(g.x);g.y=gY(g.y);if(g.full>0)g.full--;if(g.off>0)g.off--;g.a+=.12*this.gauss();
    const chew=g.full>0;let hit=-1,nd=1e9,hx=0,hy=0;
    if(!chew&&!g.off){const a0=col(g.x)+NX,b0=row(g.y)+NY;                       // look outward ring by ring and stop once nothing farther out can be nearer
      for(let r=0;r<=rings&&nd>(r-1)*(r-1)*HS*HS*(r>0?1:0);r++)for(let v=-r;v<=r;v++){const l=WR0[b0+v],s=v===-r||v===r?1:2*r||1;for(let u=-r;u<=r;u+=s)for(let i=head[l+WC[a0+u]];i>=0;i=next[i])if(on[i]){const dx=nX(wx[i]-g.x),dy=nY(wy[i]-g.y),d=dx*dx+dy*dy;if(d<nd&&(!WN||clear(g.x,g.y,dx,dy))){nd=d;hit=i;hx=dx;hy=dy}}}}
    nd=Math.sqrt(nd);
    if(hit>=0&&nd<reach+.15){const o=own[hit],ox=miX(o.x-g.x),oy=miY(o.y-g.y),q=Math.sqrt(ox*ox+oy*oy)||1;if(o.F){o.dir=[ox/q,oy/q];o.flee=40}
      if(ty[hit]===2&&rnd()<P.HARD){g.off=P.SULK;g.full=2;g.a=Math.atan2(-hy,-hx)+(rnd()-.5)*1.6}else{   // one bite takes every exposed cell within reach of the mouth; each shell there may still hold
        const X=wx[hit],Y=wy[hit],m=[],n=Math.ceil(P.MOUTH/HS),a0=col(X)+NX,b0=row(Y)+NY;
        for(let v=-n;v<=n;v++)for(let u=-n;u<=n;u++)for(let i=head[WR0[b0+v]+WC[a0+u]];i>=0;i=next[i])if(on[i]){const dx=nX(wx[i]-X),dy=nY(wy[i]-Y);if(i===hit||(dx*dx+dy*dy<P.MOUTH*P.MOUTH&&(!WN||clear(X,Y,dx,dy))&&!(ty[i]===2&&rnd()<P.HARD)))m.push(i,own[i])}
        for(let k=0;k<m.length;k+=2)if(on[m[k]]&&own[m[k]]===m[k+1]){this.hit(m[k]);this.bitten++}g.full=P.BITE;g.fed=t}}
    else if(hit>=0&&nd<smell){let q=Math.atan2(hy,hx)-g.a;q=Math.atan2(Math.sin(q),Math.cos(q));g.a+=Math.max(-.4,Math.min(.4,q))}
    if(!chew){const X0=g.x,Y0=g.y,u=g.x+P.GSPD*Math.cos(g.a),v=g.y+P.GSPD*Math.sin(g.a);g.x=gX(u);g.y=gY(v);
      // at a drawn wall it slides along toward food, or turns back; one that gets nowhere for a while gives up on that meal
      if(WN&&gOut(g)){const away=Math.atan2(PY,PX);if(hit<0||nd>=smell)g.a=away+(rnd()-.5)*2.4;else if(nX(g.x-X0)**2+nY(g.y-Y0)**2>.09*P.GSPD*P.GSPD)g.jam=0;else if(++g.jam>15){g.jam=0;g.off=P.SULK;g.a=away+(rnd()-.5)*1.6}}
      if(!WR&&(g.x!==u||g.y!==v))g.a=Math.atan2(SY/2-g.y,SX/2-g.x)+(rnd()-.5)*2.4}}   // turn back from a wall
  // bodies: earn, pay, steer, hold shape, then grow the next part
  const Bs=this.B,n0=Bs.length,ready=[];for(let z=0;z<n0;z++){const b=Bs[z];if(b.dead)continue;b.age++;const pl=b.plan,D=pl.D,n=b.n,c=b.c,N=c.length;
    if(b.age>=D[3]){this.aged++;this.die(b);continue}
    const inc=P.LIGHT*b.L,E0=b.E,need=D[1];let out=b.air>0?0:P.UPK*n;
    // swimmers push away from a fresh bite; an eye lets them leave before the bite, as soon as a grazer is in sight
    if(b.flee>0&&--b.flee===0)b.dir=null;
    if(b.F){if(b.flee>0);else if(!b.eye)b.dir=null;else if((t+b.id)%4===0)this.look(b)}else b.dir=b.flee>0?b.dir:null;
    // Two ways to update a body. One that is touching something, swimming, growing or hurt gets the full update every tick.
    // A calm one only drifts, so it moves every 4th tick and makes up the drift it skipped, which gives the same random walk.
    const swim=b.F&&b.dir,air=b.air>0;
    if(!swim&&!air&&b.busy<=t&&b.idle<3)b.idle++;
    else{const noise=Math.sqrt((b.idle+1)/n);b.idle=0;let cx=0,cy=0;
      const sl=b.sl,sk=b.sk;for(let q=0;q<n;q++){const i=sl[q];cx+=x[i];cy+=y[i]}cx/=n;cy/=n;
      const sx=wrX(cx)-cx,sy=wrY(cy)-cy;if(sx||sy){cx+=sx;cy+=sy;for(let q=0;q<n;q++){x[sl[q]]+=sx;y[sl[q]]+=sy}}   // a body that crosses an edge moves over whole
      b.x=cx;b.y=cy;const X=pl.X,Y=pl.Y,px=b.px,py=b.py;let C=Math.cos(b.phi),Q=Math.sin(b.phi);
      if(n>1){let u=0,v=0;for(let q=0;q<n;q++){const i=sl[q],k=sk[q],ax=X[k]-px,ay=Y[k]-py,dx=x[i]-cx,dy=y[i]-cy;u+=ax*dx+ay*dy;v+=ax*dy-ay*dx}const l=Math.sqrt(u*u+v*v)||1;C=u/l;Q=v/l}    // best-fitting turn
      {const e=.03*noise*this.gauss(),l=Math.sqrt(1+e*e),q=(C-e*Q)/l;Q=(Q+e*C)/l;C=q;if(n===1)b.phi=Math.atan2(Q,C)}
      let mx=.22*noise*this.gauss(),my=.22*noise*this.gauss();b.C=C;b.Q=Q;if(air){b.air--;mx=b.ux;my=b.uy}                                    // a loose germ cell drifts to its landing spot, at no cost
      b.wall=false;if(WN){if(OX.length<n){OX=new Float64Array(n*2);OY=new Float64Array(n*2)}for(let q=0;q<n;q++){const i=sl[q];OX[q]=x[i];OY[q]=y[i];if(!b.wall&&nearWall(wx[i],wy[i]))b.wall=true}}
      if(swim&&b.bent<1){const v=Math.min(P.VMAX,P.SWIM*b.F/n);let ux=b.dir[0],uy=b.dir[1];
        if(!WR){let hx=0,hy=0;for(const i of c)if(i>=0){if(x[i]+v*ux<RC||x[i]+v*ux>SX-RC)hx=1;if(y[i]+v*uy<RC||y[i]+v*uy>SY-RC)hy=1}   // heading into a wall: slide along it
          if(hx&&!hy){ux=0;uy=uy<0?-1:1}else if(hy&&!hx){uy=0;ux=ux<0?-1:1}}
        // take the clearest heading: straight on, else veer up to 75 degrees either way, else slow down. Look around once, then try each heading against that.
        const near=this.scan(b,v);if(!near&&WR&&!b.wall){mx+=v*ux;my+=v*uy}
        else{let go=false;for(let h=v;h>v/5&&!go;h/=2)for(let q=0;q<5;q++){const dx=h*(TC[q]*ux-TS[q]*uy),dy=h*(TS[q]*ux+TC[q]*uy);if(!this.blocked(b,near,dx,dy)){mx+=dx;my+=dy;go=true;break}}}
        out+=.006*b.F}
      let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,bent=0;                    // bent: how far (squared) the worst cell is from its place; a snagged body stops swimming until its shape recovers
      for(let q=0;q<n;q++){const i=sl[q],k=sk[q],ax=X[k]-px,ay=Y[k]-py;let vx=fx[i],vy=fy[i];const v=vx*vx+vy*vy;if(v>.81){const q=.9/Math.sqrt(v);vx*=q;vy*=q}
        const ex=cx+C*ax-Q*ay-x[i],ey=cy+Q*ax+C*ay-y[i],e=ex*ex+ey*ey,u=x[i]+vx+mx+.35*ex,w=y[i]+vy+my+.35*ey;if(e>bent)bent=e;x[i]=u;y[i]=w;if(WR){wx[i]=u>=0&&u<SX?u:wrX(u);wy[i]=w>=0&&w<SY?w:wrY(w)}else{if(u<x0)x0=u;if(u>x1)x1=u;if(w<y0)y0=w;if(w>y1)y1=w}}
      b.bent=bent;
      if(!WR){const sx=x0<RC?RC-x0:x1>SX-RC?SX-RC-x1:0,sy=y0<RC?RC-y0:y1>SY-RC?SY-RC-y1:0;                 // a wall pushes the whole body back, so it keeps its shape
        for(const i of c)if(i>=0){x[i]=wx[i]=Math.min(SX-RC,Math.max(RC,x[i]+sx));y[i]=wy[i]=Math.min(SY-RC,Math.max(RC,y[i]+sy))}}
      if(b.wall)this.hold(b,n)}
    b.inc=inc;b.out=out;b.E+=inc-out;
    // out of energy: use up the energy set aside, then its own cells, and die when only the core is left
    if(b.E<0){if(b.egg>0){b.egg+=b.E;b.E=0;if(b.egg<0){b.E=b.egg;b.egg=0}}
      while(b.E<0&&b.n>1){b.E+=this.shed(b);b.wait=Math.max(b.wait,2)}                          // each cell it gives up pays back part of what it cost to build
      if(b.E<0){this.starved++;this.die(b);continue}}
    if(b.wait>0)b.wait--;
    // What to work on: missing body parts first, then missing germ cells, then energy for a germ cell to take along.
    // The `early` gene is the chance to turn that around for one step: make sure there is one germ cell, and pack its energy, before the next body part.
    if(!b.air){const M=pl.body,body=n-b.k[6]<M,buds=b.k[6];let save=buds>0;                         // `save`: nothing to grow now, so put energy aside
      if(b.goal<0)b.goal=rnd()<D[0]?1:0;
      if(b.goal===1&&!buds&&body){let ok=false;for(let k=M;k<N&&!ok;k++)ok=pl[k].n.some(j=>c[j]>=0&&pl.T[j]!==6);if(!ok)b.goal=0}              // no limb is ready for a germ cell yet, so grow the body
      if(b.n<N&&!(b.goal===1&&buds>0)){save=false;
        const seed=b.goal===1||!body,cost=seed?germCost(D[3]):COST;
        if(cost+.1>2*b.n+1){if(b.goal===1)b.goal=0;else save=buds>0}                              // too small to store what a germ cell costs: grow first
        else if(b.wait>0||b.E<cost+.1);
        else if(b.again<=t){b.again=t+5;let done=false;                                             // if there is no room to grow, look again in 5 ticks
          const tryAt=k=>{if(c[k]>=0||!pl[k].n.some(j=>c[j]>=0&&pl.T[j]!==6))return false;const ax=pl.X[k]-b.px,ay=pl.Y[k]-b.py,X=b.x+b.C*ax-b.Q*ay,Y=b.y+b.Q*ax+b.C*ay;if(this.taken(X,Y,2.4,b))return false;
            const pay=cellCost(pl,k);if(b.E<pay+.1||!this.put(b,k,X,Y))return false;b.E-=pay;b.wait=4*D[2][pl[k].g][2];if(b.had[k]&&pl.T[k]!==6){this.regrown++;b.regrown++}b.had[k]=1;b.goal=-1;this.fresh.push(X,Y,b);return true};
          const part=()=>{for(let k=1;k<M&&!done;k++)done=tryAt(k)},germ=()=>{for(let k=M;k<N&&!done;k++)done=tryAt(k)};
          if(seed){germ();part()}else{part();germ()}
          if(!done){save=buds>0;b.goal=-1;b.stuck=t+5}}
        else if(b.stuck>t)save=buds>0}
      if(save){const m=Math.min(b.E-.4,need-b.egg);if(m>0){b.E-=m;b.egg+=m}}}
    b.E=Math.min(b.E,Math.max(E0,2*b.n+1));                                              // each cell can store 2 energy; the rest is lost
    if(b.egg>=need-1e-9&&b.k[6]>0)ready.push(b)}
  // the dish holds at most P.BODIES bodies; when it is full, germ cells stay on, and open places go to parents in random order
  let live=0;for(const b of Bs)if(!b.dead)live++;
  while(ready.length&&live<P.BODIES&&this.free.length){const k=Math.floor(rnd()*ready.length),b=ready[k];ready[k]=ready[ready.length-1];ready.pop();if(b.dead)continue;
    let m=Math.floor(rnd()*b.k[6]);for(let q=b.plan.body;q<b.c.length;q++)if(b.c[q]>=0&&m--===0){if(this.split(b,q))live++;break}}                 // a random one of its germ cells
  // grazers are solid: move grazers and cells apart until they no longer overlap
  const G=this.g,far2=(reach+1.2)*(reach+1.2),GG=[],GC=[];
  for(let a=0;a<G.length;a++){const g=G[a];for(let b=a+1;b<G.length;b++){const dx=nX(G[b].x-g.x);if(dx>8||dx<-8)continue;const dy=nY(G[b].y-g.y);if(dx*dx+dy*dy<64)GG.push(g,G[b])}
    const a0=col(g.x)+NX,b0=row(g.y)+NY;for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++)for(let i=head[WR0[b0+v]+WC[a0+u]];i>=0;i=next[i])if(on[i]){const dx=nX(wx[i]-g.x),dy=nY(wy[i]-g.y);if(dx*dx+dy*dy<far2)GC.push(g,i)}}
  for(let it=0,moved=true;it<3&&moved;it++){moved=false;
    for(let q=0;q<GG.length;q+=2){const g=GG[q],o=GG[q+1],dx=nX(o.x-g.x),dy=nY(o.y-g.y),z=dx*dx+dy*dy;if(z>=4*GR*GR)continue;moved=true;const d=Math.sqrt(z)||1e-3,f=.5*(2*GR-d)/d;g.x=gX(g.x-f*dx);g.y=gY(g.y-f*dy);o.x=gX(o.x+f*dx);o.y=gY(o.y+f*dy);if(WN){gOut(g);gOut(o)}}
    for(let q=0;q<GC.length;q+=2){const g=GC[q],i=GC[q+1],dx=nX(wx[i]-g.x),dy=nY(wy[i]-g.y),z=dx*dx+dy*dy;if(z>=reach*reach)continue;moved=true;const d=Math.sqrt(z)||1e-3,f=.5*(reach-d)/d;g.x=gX(g.x-f*dx);g.y=gY(g.y-f*dy);if(WN)gOut(g);
      x[i]+=f*dx;y[i]+=f*dy;if(WN){if(inWall(x[i],y[i])){x[i]-=f*dx;y[i]-=f*dy}else if(push(x[i],y[i],RC)&&!inWall(x[i]+PX,y[i]+PY)){x[i]+=PX;y[i]+=PY}}if(!WR){x[i]=Math.min(SX-RC,Math.max(RC,x[i]));y[i]=Math.min(SY-RC,Math.max(RC,y[i]))}wx[i]=wrX(x[i]);wy[i]=wrY(y[i]);own[i].busy=t+BUSY}}
  let k=0;for(let i=0;i<Bs.length;i++)if(!Bs[i].dead)Bs[k++]=Bs[i];Bs.length=k;if(this.air.length)this.air=this.air.filter(b=>!b.dead&&b.air>0);while(this.top>0&&!on[this.top-1])this.top--;
  this.sample();
  this.t++;if(this.t%this.every===0)this.record()};
// how different two bodies' DNA is; answers are kept, since neighbors meet again and again
W.gapOf=function(a,b){if(a===b)return 0;const k=a.id<b.id?a.id*67108864+b.id:b.id*67108864+a.id,m=this.kinGap;let q=m.get(k);if(q===undefined){if(m.size>40000)m.clear();q=gap(a.D,a.genes,b.D,b.genes);m.set(k,q)}return q};
// would the mouths of body a leave body b alone?
W.spares=function(a,b){return this.gapOf(a.plan,b.plan)<=a.plan.D[4]};
// An eye picks one heading. First, away from the nearest grazer. Next, a body with mouths heads for the nearest body it would bite,
// and one without heads away from the nearest body that would bite it.
W.look=function(b){let d0=P.SEE,bx=0,by=0;for(const g of this.g){const dx=nX(g.x-b.x),dy=nY(g.y-b.y),d=Math.sqrt(dx*dx+dy*dy)-GR;if(d<d0&&(!WN||clear(b.x,b.y,dx,dy))){d0=d;bx=-dx;by=-dy}}
  if(d0===P.SEE){const hunt=b.k[5]>0,s=hunt?1:-1,B=this.B;for(let i=0;i<B.length;i++){const o=B[i];if(o===b||o.dead||(!hunt&&!o.k[5]))continue;const dx=nX(o.x-b.x);if(dx>40||dx<-40)continue;const dy=nY(o.y-b.y),d=Math.sqrt(dx*dx+dy*dy)-o.far-b.far;
    if(d<d0&&!(hunt?this.spares(b,o):this.spares(o,b))&&(!WN||clear(b.x,b.y,dx,dy))){d0=d;bx=s*dx;by=s*dy}}}
  const l=Math.sqrt(bx*bx+by*by);b.dir=l?[bx/l,by/l]:null};
W.stats=function(){const o={t:this.t,g:this.g.length,n:this.n,b:this.B.length,avg:0,big:0,len:0,fit:0,mu:0,life:0,kin:0,p:[0,0,0,0,0,0,0]};for(const c of TR)o[c]=0;
  for(const b of this.B){if(b.n>o.big)o.big=b.n;o.len+=b.plan.use.length;o.mu+=b.mu;o.life+=b.plan.D[3];o.fit+=b.rec.gk;const k=b.k;if(k[1])o.L++;if(k[2])o.S++;if(k[3])o.F++;if(k[4])o.E++;if(k[5])o.M++;if(k[6])o.G++;o.kin+=b.plan.D[4];if(b.n===1)o.p[6]++;else for(let i=0;i<7;i++)o.p[i]+=k[i]}
  const B=this.B.length||1;o.avg=this.n/B;o.len/=B;o.fit/=B;o.mu/=B;o.mup=o.mu*100;o.life/=B;o.kin/=B;o.kinp=100*Math.max(0,o.kin);for(let i=0;i<7;i++)o.p[i]/=this.n||1;for(const c of TR)o[c]/=B;return o};
// Distance between two DNAs, from 0 (same) to 1 (nothing in common). Line the two gene lists up in the cheapest way:
// a gene with no partner costs 1, and two partnered genes cost the share of their six settings that differ.
// The body-wide settings count as one more gene. Divide by the length of the longer list.
// A gene's parent is compared only as "core or limb", because its number shifts whenever a gene is added before it.
// (Genes are kept as plain numbers here, six per gene, because this runs hundreds of thousands of times.)
function flat(D){const G=D[2],f=new Int32Array(G.length*6);G.forEach((g,i)=>{f[i*6]=CODE[g[0]];f[i*6+1]=g[1];f[i*6+2]=g[2];f[i*6+3]=g[3]<0?0:1;f[i*6+4]=g[4];f[i*6+5]=g[5]});return f}
let rowU=new Float64Array(64),rowV=new Float64Array(64);
function gap(A,a,B,b){const n=a.length/6,m=b.length/6;if(rowU.length<=m){rowU=new Float64Array(m*2+2);rowV=new Float64Array(m*2+2)}let u=rowU,v=rowV;for(let j=0;j<=m;j++)u[j]=j;
  for(let i=1;i<=n;i++){v[0]=i;const p=i*6-6,a0=a[p],a1=a[p+1],a2=a[p+2],a3=a[p+3],a4=a[p+4],a5=a[p+5];let left=i;
    for(let j=1,q=0;j<=m;j++,q+=6){let k=0;if(a0!==b[q])k++;if(a1!==b[q+1])k++;if(a2!==b[q+2])k++;if(a3!==b[q+3])k++;if(a4!==b[q+4])k++;if(a5!==b[q+5])k++;
      let d=u[j-1]+k/6;if(u[j]+1<d)d=u[j]+1;if(left+1<d)d=left+1;v[j]=left=d}const t=u;u=v;v=t}
  return(u[m]+((A[0]!==B[0]?1:0)+(A[1]!==B[1]?1:0)+(A[3]!==B[3]?1:0)+(A[4]!==B[4]?1:0))/4)/(Math.max(n,m)+1)}
const distance=(A,B)=>gap(A,flat(A),B,flat(B));
// Genetic diversity: how different two random living bodies are, on average. Every tick compares a few random pairs, and each graph point
// is the mean of all pairs since the last one, at least 400. The work per tick stays small and even, however long the DNA gets.
W.sample=function(){const N=this.B.length;if(N<2){this.dn=this.ds=0;this.div=0;return}for(let k=0;k<4;k++){const i=Math.floor(this.rnd()*N);let j=Math.floor(this.rnd()*(N-1));if(j>=i)j++;const a=this.B[i].plan,b=this.B[j].plan;this.ds+=a===b?0:gap(a.D,a.genes,b.D,b.genes);this.dn++}};
W.diversity=function(){const B=this.B,N=B.length;let s=0;for(let i=0;i<N;i++)for(let j=i+1;j<N;j++)if(B[i].plan!==B[j].plan)s+=gap(B[i].plan.D,B[i].plan.genes,B[j].plan.D,B[j].plan.genes);return N<2?0:2*s/(N*(N-1))};
W.record=function(){const o=this.stats();if(this.dn>=400){this.div=100*this.ds/this.dn;this.dn=this.ds=0}o.div=this.div;this.hist.push(o);if(this.hist.length>600){this.hist=this.hist.filter((_,i)=>i%2===0);this.every*=2}};
return{get SX(){return SX},get SY(){return SY},get MAX(){return MAX},setSize,setWalls,maze,inWall,WS,get WX(){return WX},get WY(){return WY},get WG(){return WG},get wallV(){return wallV},wrX,wrY,miX,miY,P,RC,GR,COST,germCost,start,NAME,TR,World,grow,plan,distance}})();
if(typeof module!=='undefined')module.exports=BD;
