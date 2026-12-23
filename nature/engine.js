// Nature: pixel organisms that photosynthesize, eat, divide and die.
//
// One stock: carbon. Each cell holds free carbon F[i]; each organism holds body carbon c. The total never changes.
//   photo : 1 free carbon in the cell + light -> 1 body carbon. The cell commits to being a plant.
//   bite  : takes body carbon from a living neighbour; the eater keeps EFF of it, the rest drops to free carbon.
//           The cell commits to being an animal.
//   costs : every instruction, upkeep, defence and action burns body carbon back into free carbon in the cell.
//   death : all body carbon goes back to free carbon in the cell.
// Free carbon spreads between neighbouring cells. There is no separate energy: burning carbon is the energy flow.
var NATURE=(function(){
// ALL lists every instruction the CPU knows, in the order of its switch cases. NAMES is the set in use; OPMAP maps an
// opcode (index into NAMES) to its case number. Removed instructions keep no letter.
const ALL=("nop-A nop-B nop-C if-n-equ if-less if-label mov-head jmp-head get-head set-flow shift-r shift-l inc dec push pop swap-stk swap add sub nand "+
  "h-copy h-alloc h-divide h-search rotate-r rotate-l photo resp bite move look kin self soil scav shell give hurt send recv coat thorn far jaw leg pump ferm stick unbond nbond fate if-other light rest bud sig").split(" ");
const REMOVED=new Set(["move","scav","give","jaw","leg","resp","pump","ferm","sig"]);
const NAMES=ALL.filter(n=>!REMOVED.has(n)),OPMAP=NAMES.map(n=>ALL.indexOf(n));
const LET="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ".slice(0,NAMES.length),NI=LET.length;
const OP={};NAMES.forEach((n,i)=>OP[n]=i);const A=n=>LET[OP[n]];
const DIRS=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
const P={
  W:100,H:100,WRAP:0,SLICE:20,
  MU:0.0075,MUEVO:1,MUMIN:0.0025,MUMAX:0.05,MUSTEP:0.2,INS:0.05,DEL:0.05,DUP:0.05,BOTCH:1,LMIN:8,LMAX:200,HSTEP:14,
  // Carbon. NUTR: free carbon per cell at the start. C_0: carbon of a dropped organism. All costs below are in carbon.
  NUTR:8,C_0:8,CMAX:12,CDIV:6,BITE:4,EFF:0.75,LIGHT:3,SHADE:3,DIFF:20,
  EINST:0.02,UPK:0.1,EBITE:0.5,EKILL:3,ESHELL:2,ETHORN:2,THIT:2,EFAR:1,UPKQ:0.1,UPKB:0,
  AMAX:30,TMAX:30,SHBLK:0.2,HURTWIN:5,FAR:3,PRED:1,PREDAT:300,LIFE:400,
  // SHARE: share of the carbon difference that flows along each bond per update. UPKB: carbon per bond per update.
  COPYN:1000,SHARE:0.25,MESH:1,CHECK:0,
  // Experiment switches. KILLB: 0 = a full eater can't
  // kill a bonded cell. BSHADE: 0 = bonded neighbours don't shade. BLOCKFREE: 1 = a plant's blocked bite costs nothing.
  KILLB:0,BSHADE:0,BLOCKFREE:0,
  // RETURN: if predators have died out, a new group arrives every RETURN updates.
  RETURN:200,
  // Trade-offs between jobs. THBLK: share of light each thorn blocks (shells block SHBLK). RESTF: upkeep factor on the update
  // after a cell rests; a cell that rested can't place a child that update. GRAD: 1 = light falls off from left to right.
  THBLK:0.2,RESTF:0.5,GRAD:1,GRAZE:1,
  // KIN: genome similarity (k-mer Jaccard) at or above which if-other treats a neighbour as kin.
  KIN:0.65,
  // PKIN: 1 = the auto-dropped predators use the kin-aware starter (if-other bite: bite only non-kin).
  PKIN:1};
const rnd=n=>Math.floor(Math.random()*n);
const pc8=x=>{let n=0;while(x){n+=x&1;x>>=1}return n};
function gauss(){let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function kmers(g){const s=new Set();for(let i=0;i+2<g.length;i++)s.add(g.charCodeAt(i)*16384+g.charCodeAt(i+1)*128+g.charCodeAt(i+2));return s}
function jac(a,b){let n=0;const [x,y]=a.size<b.size?[a,b]:[b,a];for(const k of x)if(y.has(k))n++;const u=a.size+b.size-n;return u?n/u:1}

// Hand-written genomes. Plant: photo, then copy. Predator: look, bite if something is there, turn. It stays put and
// spreads by having children into the cells its kills free up.
const ANC_PLANT="wycagcy"+A("photo")+"vfcaxgab";
const ANC_PRED="wycagcy"+A("look")+"d"+A("bite")+"z"+"vfcaxgab";
// Kin-aware predator: if-other, bite (bite only a neighbour that is not kin), turn.
const ANC_PREDK="wycagcy"+A("if-other")+A("bite")+"z"+"vfcaxgab";
// Body plant (multicellular). Setup: fate -> BX, BX+1; CX 2 -> 4. If BX < CX (depth 0-2): stick, so the child joins the
// body with fate = depth + 1. Swap, BX-1; if 3 < depth + 1 (depth 3, the rim): grow a thorn. Depth-3 cells do not stick,
// so their children are born free and found new bodies. Loop: photo; if hurt, shell; copy; divide.
// Leaf-and-mouth body (evolved in Spencer's dish, Dec 2026): grows with stick and bites strangers while it has room; a
// crowded cell falls through to photo. The diet lock then makes border cells mouths and crowded inner cells leaves.
const ANC_LEAF="wycagcOSCzSCvxPcyySCzSNzBaxggcySCab";
const ANC_BODY="wycagc"+A("fate")+"mmcmce"+A("stick")+"rne"+A("thorn")+"y"+A("photo")+A("hurt")+"d"+A("shell")+"vfcaxgab";

function Org(g){this.g=g;this.face=rnd(8);this.world=null;this.i=-1;this.uid=++Org.n;
  this.c=0;this.debt=0;this.diet=0;this.cxK=0;this.cxU=0;this.life=0;this.cP=0;this.cB=0;this.mu=P.MU;this.hue=0;this.phi=0;this.kids=0;this.dead=false;this.lit=0;this.pend=null;this.arm=0;this.thorn=0;this.bonds=0;this.stick=false;this.stickV=0;this.fate=0;this.bid=0;this.hurtU=-99;this.inbox=[];this.far=false;this.boot()}
Org.n=0;
Org.prototype.boot=function(){const g=this.g;this.mem=new Uint8Array(g.length*3+4);for(let i=0;i<g.length;i++)this.mem[i]=LET.indexOf(g[i]);
  this.len=g.length;this.L0=g.length;this.alloc=false;this.R=[0,0,0];this.h=[0,0,0,0];this.st=[[],[]];this.act=0;this.rl=[];
  this.ex=new Uint8Array(g.length);this.age=0;this.copied=0;this.km=null;};
Org.prototype.at=function(p){return this.mem[((p%this.len)+this.len)%this.len]};
Org.prototype.use=function(p){if(p<this.L0)this.ex[p]=1};
Org.prototype.modReg=function(d){const n=this.at(this.h[0]+1);if(n<3){this.h[0]=(this.h[0]+1)%this.len;this.use(this.h[0]);return n}return d};
Org.prototype.label=function(){const l=[];while(l.length<10&&this.at(this.h[0]+1)<3){this.h[0]=(this.h[0]+1)%this.len;this.use(this.h[0]);l.push(this.at(this.h[0]))}return l};
Org.prototype.kmers=function(){if(!this.km)this.km=kmers(this.g);return this.km};

// One instruction. Returns the child genome on a successful divide, else null.
// World-touching instructions go through this.world (W). ev, if given, collects what happened for the viewer.
Org.prototype.step=function(ev){const h=this.h,R=this.R,W=this.world;let adv=true;const ip=h[0],op=this.mem[ip];this.age++;if(ip<this.L0)this.ex[ip]=1;
  switch(OPMAP[op]){
  case 3:{const r=this.modReg(1);if(R[r]===R[(r+1)%3])h[0]=(h[0]+1)%this.len;break}
  case 4:{const r=this.modReg(1);if(!(R[r]<R[(r+1)%3]))h[0]=(h[0]+1)%this.len;break}
  case 5:{const l=this.label().map(c=>(c+1)%3);let ok;if(!l.length)ok=this.rl.length===0;else{ok=this.rl.length>=l.length;for(let i=0;ok&&i<l.length;i++)if(this.rl[this.rl.length-l.length+i]!==l[i])ok=false}
    if(!ok)h[0]=(h[0]+1)%this.len;if(ev)ev.cond=ok;break}
  case 6:{const k=this.modReg(0);h[k]=h[3];if(k===0)adv=false;break}
  case 7:{const k=this.modReg(0);h[k]=(((h[k]+R[2])%this.len)+this.len)%this.len;break}
  case 8:{const k=this.modReg(0);R[2]=h[k];break}
  case 9:{const r=this.modReg(2);h[3]=((R[r]%this.len)+this.len)%this.len;break}
  case 10:{const r=this.modReg(1);R[r]=R[r]>>1;break}
  case 11:{const r=this.modReg(1);R[r]=R[r]<<1;break}
  case 12:{const r=this.modReg(1);R[r]=(R[r]+1)|0;break}
  case 13:{const r=this.modReg(1);R[r]=(R[r]-1)|0;break}
  case 14:{const r=this.modReg(1);const s=this.st[this.act];s.push(R[r]);if(s.length>10)s.shift();break}
  case 15:{const r=this.modReg(1);const s=this.st[this.act];R[r]=s.length?s.pop():0;break}
  case 16:{this.act^=1;break}
  case 17:{const r=this.modReg(1),q=(r+1)%3;const t=R[r];R[r]=R[q];R[q]=t;break}
  case 18:{const r=this.modReg(1);R[r]=(R[1]+R[2])|0;break}
  case 19:{const r=this.modReg(1);R[r]=(R[1]-R[2])|0;break}
  case 20:{const r=this.modReg(1);R[r]=~(R[1]&R[2]);break}
  case 21:{const nmax=h[1]<this.L0?Math.min(P.COPYN,this.L0-h[1]):1;for(let n=0;n<nmax;n++){let x=this.at(h[1]);const w=((h[2]%this.len)+this.len)%this.len;
    if(Math.random()<(P.MUEVO?this.mu:P.MU)){x=rnd(NI);if(ev)ev.mut=true}
    this.mem[w]=x;if(x<3)this.rl.push(x);else this.rl=[];if(this.rl.length>10)this.rl.shift();
    h[1]=(h[1]+1)%this.len;h[2]=(h[2]+1)%this.len;this.copied++;
    // A multi-letter copy stops when the read head reaches the end of the parent's genome.
    if(h[1]===this.L0)break}break}
  case 22:{if(!this.alloc){this.alloc=true;R[0]=this.len;const add=Math.min(this.len*2,this.mem.length-this.len);this.len+=add;for(let i=this.len-add;i<this.len;i++)this.mem[i]=0}break}
  // h-divide does nothing while an earlier child is still waiting for room (see World.birth).
  case 23:{if(!this.alloc||this.pend){if(ev)ev.fail=true;break}const rd=h[1],wr=h[2]===0?this.len:h[2],cs=P.BOTCH?this.L0:rd,cl=wr-cs;
    if(rd>=P.LMIN&&cl>=P.LMIN&&cl>=this.L0*0.5&&cl<=this.L0*2&&cl<=Math.max(P.LMAX,this.L0)&&(P.BOTCH?(rd>=this.L0*0.5&&rd<=this.L0&&wr>this.L0):rd===this.L0)&&this.copied>=cl*0.5){
      let c="";for(let i=cs;i<wr;i++)c+=LET[this.mem[i]];
      const mr=(P.MUEVO?this.mu:P.MU)/P.MU;
      if(Math.random()<P.INS*mr&&c.length<P.LMAX){const p=rnd(c.length+1);c=c.slice(0,p)+LET[rnd(NI)]+c.slice(p)}
      if(Math.random()<P.DUP*mr){const k=3+rnd(8),a0=rnd(Math.max(1,c.length-k)),seg=c.substr(a0,k);if(c.length+seg.length<=P.LMAX){const q=rnd(c.length+1);c=c.slice(0,q)+seg+c.slice(q)}}
      if(Math.random()<P.DEL*mr&&c.length>P.LMIN){const p=rnd(c.length);c=c.slice(0,p)+c.slice(p+1)}
      let pg="";for(let i=0;i<this.L0;i++)pg+=LET[this.mem[i]];
      // Complexity meter: what this cell ran in the copy cycle that just ended. cxU = genome letters used (run, or read as a
      // label), cxK = how many different instructions those letters are.
      let used=0;const kinds=new Set();for(let i=0;i<this.L0;i++)if(this.ex[i]){used++;kinds.add(this.mem[i])}
      this.gest=this.age;this.g=pg;this.boot();this.cxU=used;this.cxK=kinds.size;if(ev)ev.divide=true;return c}
    if(ev)ev.fail=true;break}
  case 24:{const lab=this.label();if(!lab.length){h[3]=(h[0]+1)%this.len;R[1]=0;R[2]=0}
    else{const cl=lab.map(c=>(c+1)%3);let found=-1;for(let k=1;k<=this.len&&found<0;k++){const q=h[0]+k;let ok=true;for(let i=0;i<cl.length;i++)if(this.at(q+i)!==cl[i]){ok=false;break}if(ok)found=(q+cl.length-1)%this.len}
      if(found>=0)for(let i=0;i<cl.length;i++)this.use(((found-i)%this.len+this.len)%this.len);if(found<0)found=h[0];R[1]=(((found-h[0])%this.len)+this.len)%this.len;R[2]=lab.length;h[3]=(found+1)%this.len}break}
  case 25:{this.face=(this.face+1)%8;break}
  case 26:{this.face=(this.face+7)%8;break}
  case 27:{const ok=W?W.photo(this):false;if(ev)ev.ok=ok;break}
  case 29:{const t=W?W.bite(this):0;if(ev)ev.took=t;break}
  case 31:{const r=this.modReg(1);R[r]=W?W.look(this):0;break}
  case 32:{const r=this.modReg(1);R[r]=W?W.kin(this):-1;break}
  // self: BX = own carbon, CX = diet (0 not yet, 1 plant, 2 animal). soil: BX = free carbon here, CX = in the faced cell.
  case 33:{R[1]=this.c;R[2]=this.diet;break}
  case 34:{if(W){R[1]=W.F[this.i];const j=W.facedIndex(this);R[2]=j<0?-1:W.F[j]}else{R[1]=0;R[2]=0}break}
  case 36:{const ok=W?W.shell(this):false;if(ev)ev.ok=ok;break}
  case 38:{const r=this.modReg(1);R[r]=W&&W.update-this.hurtU<=P.HURTWIN?1:0;break}
  case 39:{const r=this.modReg(1);const q=W?W.faced(this):null;if(q){q.inbox.push(R[r]);if(q.inbox.length>4)q.inbox.shift()}break}
  case 40:{const r=this.modReg(1);R[r]=this.inbox.length?this.inbox.shift():0;break}
  case 41:{const ok=W?W.coat(this):false;if(ev)ev.ok=ok;break}
  case 42:{if(W&&this.thorn<P.TMAX&&this.c>P.ETHORN){W.spend(this,P.ETHORN);this.thorn++}break}
  case 43:{if(W&&!this.far&&this.c>P.EFAR){W.spend(this,P.EFAR);this.far=true}break}
  // stick: the next child is born bonded, and starts with fate = this cell's BX right now (asymmetric division).
  case 48:{this.stick=true;this.stickV=R[1];break}
  case 51:{const r=this.modReg(1);R[r]=this.fate;break}
  // if-other: run the next instruction only if the faced cell holds an organism that is not kin (genome similarity under KIN).
  case 52:{const q=W?W.faced(this):null;const ok=!!q&&jac(this.kmers(),q.kmers())<P.KIN;if(!ok)h[0]=(h[0]+1)%this.len;if(ev)ev.cond=ok;break}
  // light: BX = light units this cell gets this update (less when shaded). rest: end this cell's turn now (saves instruction costs).
  // bud: break every bond of this cell and give it a new body id, so its stuck children grow a new body around it.
  case 53:{const r=this.modReg(1);R[r]=this.lit0|0;break}
  case 54:{this.resting=true;this.rested=true;if(W)this.restU=W.update;break}
  case 55:{if(W)W.bud(this);break}
  case 49:{if(W)W.unbond(this);break}
  case 50:{const r=this.modReg(1);let b=this.bonds,n=0;while(b){n+=b&1;b>>=1}R[r]=n;break}
  }
  if(adv)h[0]=(h[0]+1)%this.len;return null};

// ---------------- World ----------------
// Each cell: an organism (grid[i]) or nothing, plus free carbon F[i].
function World(W,H,anc){W=W||P.W;H=H||P.H;this.W=W;this.H=H;const N=this.N=W*H;
  this.grid=new Array(N).fill(null);this.F=new Int32Array(N).fill(P.NUTR);
  this.update=0;this.births=0;this.aborts=0;this.deaths={age:0,starved:0,eaten:0,killed:0};
  const c=Math.floor(H/2)*W+Math.floor(W/2);this.T0=this.totals();this.seed(anc||ANC_PLANT,c)}
World.prototype.place=function(o,i,c,hue,phi){o.world=this;o.i=i;o.c=c;o.hue=hue;o.phi=phi==null?rnd(360):phi;o.born=this.update;this.grid[i]=o;return o};
World.prototype.at=function(i,dx,dy){let x=i%this.W+dx,y=((i/this.W)|0)+dy;if(P.WRAP){x=(x+this.W)%this.W;y=(y+this.H)%this.H}else if(x<0||y<0||x>=this.W||y>=this.H)return -1;return y*this.W+x};
World.prototype.cell=function(i,d){return this.at(i,DIRS[d][0],DIRS[d][1])};
World.prototype.facedIndex=function(o){return this.cell(o.i,o.face)};
World.prototype.faced=function(o){const j=this.facedIndex(o);return j<0?null:this.grid[j]};

// --- carbon ---
// spend: a cost of x carbon. Costs pile up in o.debt; each whole unit burns one body carbon into free carbon in the cell.
// If the body runs out, the cell starves (it dies at the end of the instruction). An unpaid cost stays as debt; it is never forgiven.
World.prototype.spend=function(o,x){o.debt+=x;if(o.debt>=1){const n=Math.min(Math.floor(o.debt),o.c);o.debt-=n;o.c-=n;this.F[o.i]+=n}};
// photo: one free carbon in the cell + one light unit -> one body carbon. Fails if the cell is an animal, has no light left,
// has no free carbon, or is full. Each shell point blocks SHBLK of the light and each thorn THBLK (the light unit is spent,
// the step fails), so a defended cell is a poorer leaf.
World.prototype.photo=function(o){const i=o.i;if(o.diet===2||o.lit<=0||this.F[i]<=0||o.c>=P.CMAX)return false;
  if((o.arm>0||o.thorn>0)&&Math.random()>=Math.pow(1-P.SHBLK,o.arm)*Math.pow(1-P.THBLK,o.thorn)){o.lit--;return false}
  o.lit--;this.F[i]--;o.c++;o.cP++;o.diet=1;return true};
// bite: living organisms only, never a cell bonded to the biter. Costs EBITE per try. Plants (cells that ever photosynthesized) can't bite. There is no lock
// and key: a bite always lands unless a defense stops it. The target is marked hurt, and each of its thorns costs the biter THIT. A shell point absorbs the bite. Otherwise the
// eater takes up to BITE carbon, sized to what it can hold; it keeps EFF of it and the rest drops to free carbon. A full eater
// kills instead (costs EKILL), freeing the cell for its waiting child. A bite that takes carbon or kills makes the cell an animal.
World.prototype.bite=function(o){if(o.diet===1&&P.BLOCKFREE)return 0;this.spend(o,P.EBITE);if(o.diet===1||!P.PRED)return 0;const j=this.facedIndex(o);if(j<0)return 0;
  const q=this.grid[j];if(!q||q===o)return 0;
  // A cell can't bite a cell it is bonded to: a body does not eat itself.
  if(o.bonds>>o.face&1)return 0;
  q.hurtU=this.update;if(q.thorn){this.spend(o,P.THIT*q.thorn);if(o.c<=0)return 0}
  if(q.arm>0){q.arm--;return 0}
  if(o.c>=P.CMAX){if(q.bonds&&!P.KILLB)return 0;this.spend(o,P.EKILL);o.diet=2;this.die(q,'killed');this.place2(o);return 0}
  // Grazing (GRAZE 1): a bite can't take a body cell (one with bonds) below 1 carbon, so carnivores graze bodies instead of
  // dismantling them.
  const t=Math.max(0,Math.min(P.BITE,P.GRAZE&&q.bonds?q.c-1:q.c,Math.ceil((P.CMAX-o.c)/P.EFF)));if(!t)return 0;
  let g=Math.floor(t*P.EFF);if(Math.random()<t*P.EFF-g)g++;g=Math.min(g,P.CMAX-o.c);
  q.c-=t;o.c+=g;o.cB+=g;this.F[j]+=t-g;o.diet=2;
  if(q.c<=0){this.unbondAll(q);this.grid[j]=null;q.dead=true;this.deaths.eaten++;this.place2(o)}return t};
// coat: spend ESHELL of your own carbon to give the faced cell one shell point. Only works on a cell bonded to this one, so
// giving happens only inside a body; separate organisms never share.
World.prototype.coat=function(o){const q=this.faced(o);if(!q||!(o.bonds>>o.face&1)||q.arm>=P.AMAX||o.c<=P.ESHELL)return false;this.spend(o,P.ESHELL);q.arm++;return true};
World.prototype.shell=function(o){if(o.arm>=P.AMAX||o.c<=P.ESHELL)return false;this.spend(o,P.ESHELL);o.arm++;return true};
// Bonds. o.bonds is an 8-bit mask over DIRS; a bond is always recorded on both cells (bit d here, bit d+4 there).
// Body id: a stable name for a body, for display. A cell adopts its partner's id when it bonds; a fresh pair takes the first cell's uid.
World.prototype.link=function(a,d,b){a.bonds|=1<<d;b.bonds|=1<<((d+4)%8);if(!a.bid)a.bid=b.bid||a.uid;if(!b.bid)b.bid=a.bid};
World.prototype.dirTo=function(i,j){for(let d=0;d<8;d++)if(this.cell(i,d)===j)return d;return -1};
// Bonds form only at birth: a child born after stick is bonded to its parent. Separate organisms never bond.
// unbond: break the bond with the faced cell, if any.
World.prototype.unbond=function(o){if(!(o.bonds>>o.face&1))return;o.bonds&=~(1<<o.face);const q=this.faced(o);if(q)q.bonds&=~(1<<((o.face+4)%8))};
World.prototype.unbondAll=function(o){if(!o.bonds)return;for(let d=0;d<8;d++)if(o.bonds>>d&1){const k=this.cell(o.i,d),q=k<0?null:this.grid[k];if(q)q.bonds&=~(1<<((d+4)%8))}o.bonds=0};
// Sharing: each update, body carbon flows along every bond from the fuller cell to the emptier one (SHARE of the
// difference, rounded at random). Whole units only, so the total is exact.
World.prototype.share=function(){const G=this.grid;for(let i=0;i<this.N;i++){const o=G[i];if(!o||!o.bonds)continue;
  for(let d=0;d<4;d++)if(o.bonds>>d&1){const k=this.cell(i,d),q=k<0?null:G[k];if(!q)continue;const x=(o.c-q.c)*P.SHARE,m=Math.abs(x);let f=Math.floor(m);if(Math.random()<m-f)f++;
    if(!f)continue;if(x>0){f=Math.min(f,P.CMAX-q.c);o.c-=f;q.c+=f}else{f=Math.min(f,P.CMAX-o.c);q.c-=f;o.c+=f}}}};
// Bodies: connected groups of bonded cells. Returns a label per cell (the smallest uid in its body, or 0 for single cells).
World.prototype.bodies=function(){const G=this.grid,N=this.N,lab=new Float64Array(N),seen=new Uint8Array(N);let nb=0,cells=0,big=0;const st=[],sizes=[];
  for(let i=0;i<N;i++){const o=G[i];if(!o||!o.bonds||seen[i])continue;st.length=0;st.push(i);seen[i]=1;const mem=[];let mn=Infinity;
    while(st.length){const a=st.pop();mem.push(a);const oa=G[a];if(oa.uid<mn)mn=oa.uid;for(let d=0;d<8;d++)if(oa.bonds>>d&1){const k=this.cell(a,d);if(k>=0&&G[k]&&!seen[k]){seen[k]=1;st.push(k)}}}
    if(mem.length>1){nb++;cells+=mem.length;sizes.push(mem.length);if(mem.length>big)big=mem.length;for(const a of mem)lab[a]=mn}}
  return {lab,nb,cells,big,avg:mean(sizes)}};
// look: 0 empty, 1 plant, 2 animal, 3 undecided (no diet yet), 4 wall, 5 a cell of its own body (bonded to it).
World.prototype.look=function(o){const j=this.facedIndex(o);if(j<0)return 4;const q=this.grid[j];if(!q)return 0;if(o.bonds>>o.face&1)return 5;return q.diet===1?1:q.diet===2?2:3};
World.prototype.kin=function(o){const j=this.facedIndex(o),q=j<0?null:this.grid[j];if(!q)return -1;return Math.round(100*jac(o.kmers(),q.kmers()))};

// Death: all body carbon goes back to free carbon in the cell.
// bud: cut all bonds and start a new body id, so this cell's stuck children found a new body instead of rejoining the old one.
// Light gradient: full light LIGHT*1.5 at the left edge, falling to LIGHT*0.5 at the right edge (at least 1).
World.prototype.lightAt=function(i){const x=i%this.W;return Math.max(1,Math.round(P.LIGHT*(1.5-x/Math.max(1,this.W-1))))};
// Cell type, for the specialization meter: diet x (has thorns) x (has a shell) x (rested in the last 10 updates).
World.prototype.ctype=function(o){return o.diet*8+(o.thorn>0?4:0)+(o.arm>0?2:0)+(o.restU!=null&&this.update-o.restU<=10?1:0)};
World.prototype.bud=function(o){this.unbondAll(o);o.bid=o.uid};
World.prototype.die=function(o,why){if(o.dead)return;this.unbondAll(o);o.dead=true;this.grid[o.i]=null;this.F[o.i]+=o.c;o.c=0;this.deaths[why]++};

// Gestation. A finished copy is held as the parent's pending child (one slot; a newer copy replaces it, wasting the old one).
// The child is placed when a neighbour cell is empty: at the start of the parent's turn, right after it copies or kills.
// The faced cell is used if empty, else a random empty neighbour (far: 2 to 3 cells ahead, if empty).
// The baby takes half the parent's body carbon. It starts with no diet: it commits on its own first photo or bite.
World.prototype.birth=function(o,g){if(o.pend)this.aborts++;o.pend=g;return this.place2(o)};
World.prototype.place2=function(o){if(!o.pend||o.dead||o.c<P.CDIV||o.noBirthU===this.update)return null;const i=o.i;let j=-1;
  // far is ignored for a stuck child: it must be born next door to bond.
  if(o.far&&!o.stick){const dx=DIRS[o.face][0],dy=DIRS[o.face][1];for(let k=P.FAR;k>=2&&j<0;k--){const t=this.at(i,dx*k,dy*k);if(t>=0&&!this.grid[t])j=t}}
  // A stuck child is born only up, down, left or right (bodies are 4-connected); a free child may use any of the 8 neighbours.
  const st=o.stick?2:1,f=this.facedIndex(o);if(j<0&&f>=0&&!this.grid[f]&&o.face%st===0)j=f;
  else if(j<0){let n=0;for(let d=0;d<8;d+=st){const k=this.cell(i,d);if(k>=0&&!this.grid[k]&&Math.random()*(++n)<1)j=k}}
  if(j<0)return null;const g=o.pend;o.pend=null;o.far=false;
  const half=Math.floor(o.c/2);o.c-=half;
  const kid=new Org(g);const mut=g!==o.g;
  kid.mu=P.MUEVO?Math.min(P.MUMAX,Math.max(P.MUMIN,o.mu*Math.exp(P.MUSTEP*gauss()))):P.MU;
  const dr=()=>mut?(Math.random()-0.5)*2*P.HSTEP:0;this.place(kid,j,half,(o.hue+dr()+360)%360,(o.phi+dr()+360)%360);
  kid.face=rnd(8);o.kids++;
  // A stuck child bonds to its parent and to every up/down/left/right neighbour already in the same body (same body id), so
  // a body is a mesh rather than a family tree, and one death does not split it. There are no diagonal bonds.
  if(o.stick){o.stick=false;kid.fate=o.stickV;const d=this.dirTo(i,j);if(d>=0){this.link(o,d,kid);
    if(P.MESH)for(let e=0;e<8;e+=2){if(kid.bonds>>e&1)continue;const k=this.cell(j,e),q=k<0?null:this.grid[k];if(q&&q.bonds&&q.bid===kid.bid)this.link(kid,e,q)}}}this.births++;return kid};

// Free carbon spreads between each cell and its right and lower neighbours. The flow is (difference)/DIFF, rounded at random
// so small gradients still even out. Every unit that leaves one cell arrives in the other, so the total is exact.
World.prototype.diffuse=function(a){const W=this.W,H=this.H,D=P.DIFF;
  const flow=(i,j)=>{const d=a[i]-a[j];if(!d)return;const m=Math.abs(d);let f=Math.floor(m/D);if(Math.random()<(m%D)/D)f++;if(!f)return;if(d>0){a[i]-=f;a[j]+=f}else{a[i]+=f;a[j]-=f}};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;
    if(x+1<W)flow(i,i+1);else if(P.WRAP)flow(i,y*W);
    if(y+1<H)flow(i,i+W);else if(P.WRAP)flow(i,x)}};

World.prototype.step=function(){const G=this.grid,u=this.update;
  // Predators arrive on their own at update PREDAT (if predation is on): one per 500 cells, at least 5.
  // If they ever die out (no cell that can bite: an animal, or an undecided cell whose genome holds bite), a new group
  // arrives at the next multiple of RETURN updates (RETURN 0 = never).
  let back=false;if(P.PRED&&P.RETURN>0&&u>P.PREDAT&&u%P.RETURN===0){back=true;const bl=LET[OP.bite];for(let i=0;i<this.N&&back;i++){const o=G[i];if(o&&(o.diet===2||(o.diet===0&&o.g.includes(bl))))back=false}}
  if(P.PRED&&P.PREDAT>0&&(u===P.PREDAT||back)){this.drop(P.PKIN?ANC_PREDK:ANC_PRED,Math.max(5,Math.round(this.N/500)));if(back)this.returns=(this.returns||0)+1}const order=[];for(let i=0;i<this.N;i++)if(G[i])order.push(G[i]);
  for(let k=order.length-1;k>0;k--){const j=rnd(k+1);const t=order[k];order[k]=order[j];order[j]=t}
  for(const o of order){if(o.dead||o.born===u)continue;
    // Shading: every SHADE living neighbours take one light unit away, down to 1. Cells bonded to it don't count (BSHADE 0):
    // a body arranges its cells so they don't shade each other.
    let nb=0;if(P.SHADE>0)for(let d=0;d<8;d++){const k=this.cell(o.i,d);if(k>=0&&G[k]&&(P.BSHADE||!(o.bonds>>d&1)))nb++}
    const L0=P.GRAD?this.lightAt(o.i):P.LIGHT;o.lit=P.SHADE>0?Math.max(1,L0-Math.floor(nb/P.SHADE)):L0;o.lit0=o.lit;o.life++;
    if(o.life>P.LIFE){this.die(o,'age');continue}
    const rested=o.rested;o.rested=false;
    this.spend(o,(P.UPK+P.UPKQ*(o.arm*o.arm+o.thorn*o.thorn)+P.UPKB*pc8(o.bonds))*(rested?P.RESTF:1));
    if(o.c<=0){this.die(o,'starved');continue}
    if(rested)o.noBirthU=this.update;if(o.pend&&!rested)this.place2(o);
    for(let s=0;s<P.SLICE;s++){o.debt+=P.EINST;if(o.debt>=1)this.spend(o,0);if(o.c<=0||o.dead)break;const g=o.step(null);if(g)this.birth(o,g);if(o.resting){o.resting=false;break}}
    if(!o.dead&&o.c<=0)this.die(o,'starved')}
  this.share();this.diffuse(this.F);this.update++;
  if(P.CHECK){const t=this.totals();if(t.C!==this.T0.C)throw new Error('conservation broken at update '+this.update+': '+JSON.stringify(t)+' vs '+JSON.stringify(this.T0))}};

// Add n copies of a genome on random cells, replacing whatever is there. Each new organism takes the carbon of the organism
// it replaces, then tops up to C_0 from the cell's free carbon. The total holds.
// Starting color of a spawned organism (lineage hue, phi): red if its genome can bite but not photosynthesize (a predator),
// green otherwise (a plant). phi 0 is the most saturated shade. Children drift from here as they mutate.
const startHue=g=>g.includes(LET[OP.bite])&&!g.includes(LET[OP.photo])?25:145;
World.prototype.drop=function(g,n){let put=0;const bh=startHue(g),bp=0;for(let tries=0;put<n&&tries<n*50;tries++){const i=rnd(this.N);
  const q=this.grid[i];let c=0;if(q){this.unbondAll(q);c=q.c;q.c=0;q.dead=true;this.grid[i]=null}
  const add=Math.max(0,Math.min(Math.min(P.C_0,P.CMAX)-c,this.F[i]));this.F[i]-=add;c+=add;
  if(c<1){this.F[i]+=c;continue}this.place(new Org(g),i,c,bh,bp);put++}return put};
// The first organism: placed at cell i with up to C_0 carbon taken from free carbon (its own cell first, then neighbours).
World.prototype.seed=function(g,i){let c=0;const C0=Math.min(P.C_0,P.CMAX),take=k=>{const a=Math.min(C0-c,this.F[k]);this.F[k]-=a;c+=a};take(i);
  for(let d=0;d<8&&c<C0;d++){const k=this.cell(i,d);if(k>=0)take(k)}this.place(new Org(g),i,c,startHue(g),0);this.T0=this.totals()};

World.prototype.totals=function(){let free=0,live=0;for(let i=0;i<this.N;i++){free+=this.F[i];const o=this.grid[i];if(o)live+=o.c}return {free,live,C:free+live}};
const mean=a=>{const n=a.length;if(!n)return 0;let t=0;for(const x of a)t+=x;return t/n};
// Diet: each cell commits on its first photo (plant) or first bite that lands (animal). New cells are undecided.
// Complexity: averages and maximum over cells that have finished at least one copy cycle.
World.prototype.stats=function(){let n=0,pl=0,an=0,un=0,sh=0,th=0,kmax=0;const L=[],M=[],K=[],U=[];
  for(let i=0;i<this.N;i++){const o=this.grid[i];if(!o)continue;n++;if(o.arm>0)sh++;if(o.thorn>0)th++;L.push(o.g.length);M.push(o.mu);
    if(o.cxK){K.push(o.cxK);U.push(o.cxU);if(o.cxK>kmax)kmax=o.cxK}
    if(o.diet===1)pl++;else if(o.diet===2)an++;else un++}
  const t=this.totals(),bd=this._bd=this.bodies();
  // Specialization meter: distinct cell types in each body (bodies of 2+ cells). best: the top bodies of this moment.
  const per=new Map();for(let i=0;i<this.N;i++){const L=bd.lab[i];if(!L)continue;const o=this.grid[i];let b=per.get(L);if(!b){b={ty:new Set(),n:0,g:o.g};per.set(L,b)}b.ty.add(this.ctype(o));b.n++}
  const TY=[];let tmax=0;const best=[];for(const b of per.values()){TY.push(b.ty.size);if(b.ty.size>tmax)tmax=b.ty.size;best.push({types:b.ty.size,size:b.n,g:b.g})}
  best.sort((a,b)=>b.types-a.types||b.size-a.size);best.length=Math.min(best.length,8);
  return {avgTypes:mean(TY),maxTypes:tmax,best,update:this.update,bodies:bd.nb,inBodies:bd.cells,bigBody:bd.big,avgBody:bd.avg,n,shelled:sh,thorny:th,plants:pl,animals:an,undecided:un,
    avgLen:mean(L),avgMu:mean(M),cxK:mean(K),cxKmax:kmax,cxU:mean(U),...t,births:this.births,aborts:this.aborts,deaths:{...this.deaths}}};

return {P,ALL,NAMES,LET,NI,OP,DIRS,Org,World,kmers,jac,ANC_PLANT,ANC_PRED,ANC_PREDK,ANC_BODY,ANC_LEAF};
})();

if(typeof module!=="undefined")module.exports=NATURE;
