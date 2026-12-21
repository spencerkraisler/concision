// Nature: pixel organisms that photosynthesize, eat, breathe, die and rot.
// Carbon and oxygen are conserved exactly. Energy is not.
//
// Chemistry (all counts are integers; biomass is pure carbon):
//   photo : CO2 + light -> C(body) + O2      (+EPHOTO energy)
//   resp  : C(body) + O2 -> CO2              (+ERESP energy)
//   rot   : C(corpse) + O2 -> CO2
//   bite  : moves carbon from a living organism into the eater (a full eater kills instead, leaving a corpse)
//   scav  : moves carbon from a corpse into the eater
// So  N_CO2 + N_O2  and  N_CO2 + C_living + C_corpse  never change.
var NATURE=(function(){
// ALL lists every instruction the CPU knows, in the order of its switch cases. NAMES is the set in use; OPMAP maps an
// opcode (index into NAMES) to its case number. Removed instructions keep no letter.
const ALL=("nop-A nop-B nop-C if-n-equ if-less if-label mov-head jmp-head get-head set-flow shift-r shift-l inc dec push pop swap-stk swap add sub nand "+
  "h-copy h-alloc h-divide h-search rotate-r rotate-l photo resp bite move look kin self air scav shell give hurt send recv coat thorn far jaw leg pump ferm stick unbond nbond fate").split(" ");
const REMOVED=new Set(["move","scav","give","jaw","leg"]);
const NAMES=ALL.filter(n=>!REMOVED.has(n)),OPMAP=NAMES.map(n=>ALL.indexOf(n));
const LET="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ".slice(0,NAMES.length),NI=LET.length;
const OP={};NAMES.forEach((n,i)=>OP[n]=i);const A=n=>LET[OP[n]];
const DIRS=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
const P={
  W:100,H:100,WRAP:0,SLICE:20,
  MU:0.0075,MUEVO:1,MUMIN:0.0005,MUMAX:0.05,MUSTEP:0.2,INS:0.05,DEL:0.05,DUP:0.02,BOTCH:1,LMIN:8,LMAX:200,HSTEP:14,
  LIGHT:3,EPHOTO:1,ERESP:3,EINST:0.02,EBITE:0.5,EFAR:1,UPK:0.1,UPKC:0.01,EMAX:60,
  CMAX:12,CDIV:6,BITE:4,EKILL:3,ESHELL:2,AMAX:30,UPKQ:0.1,MATCHPOW:1,PBIT:0.003,SPEC:1,SPECPOW:2,PREDAT:300,EFF:0.75,UPKL:0,EPUMP:0.5,PUMPN:2,EFERM:1,SHADE:3,HURTWIN:5,ETHORN:2,TMAX:30,THIT:2,FAR:3,PRED:1,LIFE:400,ROT:0.03,DIFF:20,CO2_0:24,O2_0:2,C_0:10,E_0:20,
  COPYN:1000,UPKB:0.05,SHARE:0.25,SHBLK:0.2,MESH:1,CHECK:0};
const rnd=n=>Math.floor(Math.random()*n);
const pc8=x=>{let n=0;while(x){n+=x&1;x>>=1}return n};
function gauss(){let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function kmers(g){const s=new Set();for(let i=0;i+2<g.length;i++)s.add(g.charCodeAt(i)*16384+g.charCodeAt(i+1)*128+g.charCodeAt(i+2));return s}
function jac(a,b){let n=0;const [x,y]=a.size<b.size?[a,b]:[b,a];for(const k of x)if(y.has(k))n++;const u=a.size+b.size-n;return u?n/u:1}

// Hand-written genomes. Plant: photo once per copied instruction. Predator: look, bite if something is there, move, breathe.
// Plant: photo, then copy. Predator: look, bite if something is there, turn, breathe. It stays put and spreads only by
// having children into the corpses of its kills.
const ANC_PLANT="wycagcy"+A("photo")+"vfcaxgab";
const ANC_PRED="wycagcy"+A("look")+"d"+A("bite")+"z"+A("resp")+"vfcaxgab";
// Body plant (multicellular). Setup: fate -> BX, BX+1; CX 2 -> 4. If BX < CX (depth 0-2): stick, so the child joins the
// body with fate = depth + 1. Swap, BX-1; if 3 < depth + 1 (depth 3, the rim): grow a thorn. Depth-3 cells do not stick,
// so their children are born free and found new bodies. Loop: photo; resp (burn a carbon for energy, so a full cell can
// keep photosynthesizing); if hurt, shell; copy; divide.
const ANC_BODY="wycagc"+A("fate")+"mmcmce"+A("stick")+"rne"+A("thorn")+"y"+A("photo")+A("resp")+A("hurt")+"d"+A("shell")+"vfcaxgab";

function Org(g){this.g=g;this.face=rnd(8);this.world=null;this.i=-1;this.uid=++Org.n;
  this.c=0;this.e=0;this.life=0;this.cP=0;this.cB=0;this.mu=P.MU;this.hue=0;this.phi=0;this.kids=0;this.dead=false;this.lit=0;this.pend=null;this.arm=0;this.thorn=0;this.sig=0;this.key=0;this.bonds=0;this.stick=false;this.stickV=0;this.fate=0;this.bid=0;this.hurtU=-99;this.inbox=[];this.far=false;this.boot()}
Org.n=0;
Org.prototype.boot=function(){const g=this.g;this.mem=new Uint8Array(g.length*3+4);for(let i=0;i<g.length;i++)this.mem[i]=LET.indexOf(g[i]);
  this.len=g.length;this.L0=g.length;this.alloc=false;this.R=[0,0,0];this.h=[0,0,0,0];this.st=[[],[]];this.act=0;this.rl=[];
  this.ex=new Uint8Array(g.length);this.age=0;this.copied=0;this.km=null;
  // Food skills come from the genome: fp = share of food letters that are photo, fb = share that are bite or scav.
  let p=0,b=0;for(let i=0;i<g.length;i++){const c=this.mem[i];if(c===OP.photo)p++;else if(c===OP.bite)b++}
  // Skills are the shares raised to SPECPOW, so a half-and-half genome is worse in total than a specialist.
  this.fp=p+b?Math.pow(p/(p+b),P.SPECPOW):1;this.fb=p+b?Math.pow(b/(p+b),P.SPECPOW):1;
  // For display: bite share of food letters, 0 to 254; 255 if the genome has no food letters.
  this.food=p+b?Math.round(254*b/(p+b)):255};
Org.prototype.at=function(p){return this.mem[((p%this.len)+this.len)%this.len]};
Org.prototype.use=function(p){if(p<this.L0)this.ex[p]=1};
Org.prototype.modReg=function(d){const n=this.at(this.h[0]+1);if(n<3){this.h[0]=(this.h[0]+1)%this.len;this.use(this.h[0]);return n}return d};
Org.prototype.label=function(){const l=[];while(l.length<10&&this.at(this.h[0]+1)<3){this.h[0]=(this.h[0]+1)%this.len;this.use(this.h[0]);l.push(this.at(this.h[0]))}return l};
Org.prototype.kmers=function(){if(!this.km)this.km=kmers(this.g);return this.km};
Org.prototype.diet=function(){const t=this.cP+this.cB;return t?this.cB/t:-1};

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
      this.gest=this.age;this.g=pg;this.boot();if(ev)ev.divide=true;return c}
    if(ev)ev.fail=true;break}
  case 24:{const lab=this.label();if(!lab.length){h[3]=(h[0]+1)%this.len;R[1]=0;R[2]=0}
    else{const cl=lab.map(c=>(c+1)%3);let found=-1;for(let k=1;k<=this.len&&found<0;k++){const q=h[0]+k;let ok=true;for(let i=0;i<cl.length;i++)if(this.at(q+i)!==cl[i]){ok=false;break}if(ok)found=(q+cl.length-1)%this.len}
      if(found>=0)for(let i=0;i<cl.length;i++)this.use(((found-i)%this.len+this.len)%this.len);if(found<0)found=h[0];R[1]=(((found-h[0])%this.len)+this.len)%this.len;R[2]=lab.length;h[3]=(found+1)%this.len}break}
  case 25:{this.face=(this.face+1)%8;break}
  case 26:{this.face=(this.face+7)%8;break}
  case 27:{const ok=W?W.photo(this):false;if(ev)ev.ok=ok;break}
  case 28:{const ok=W?W.resp(this):false;if(ev)ev.ok=ok;break}
  case 29:{const t=W?W.bite(this):0;if(ev)ev.took=t;break}
  case 31:{const r=this.modReg(1);R[r]=W?W.look(this):0;break}
  case 32:{const r=this.modReg(1);R[r]=W?W.kin(this):-1;break}
  case 33:{R[1]=this.c;R[2]=Math.floor(this.e);break}
  case 34:{if(W){R[1]=W.O2[this.i];R[2]=W.CO2[this.i]}else{R[1]=0;R[2]=0}break}
  case 36:{const ok=W?W.shell(this):false;if(ev)ev.ok=ok;break}
  case 38:{const r=this.modReg(1);R[r]=W&&W.update-this.hurtU<=P.HURTWIN?1:0;break}
  case 39:{const r=this.modReg(1);const q=W?W.faced(this):null;if(q){q.inbox.push(R[r]);if(q.inbox.length>4)q.inbox.shift()}break}
  case 40:{const r=this.modReg(1);R[r]=this.inbox.length?this.inbox.shift():0;break}
  case 41:{const ok=W?W.coat(this):false;if(ev)ev.ok=ok;break}
  case 42:{if(this.thorn<P.TMAX&&this.e>P.ETHORN){this.e-=P.ETHORN;this.thorn++}break}
  case 43:{if(!this.far&&this.e>P.EFAR){this.e-=P.EFAR;this.far=true}break}
  case 46:{const r=this.modReg(1);const ok=W?W.pump(this,r===2):false;if(ev)ev.ok=ok;break}
  case 47:{const ok=W?W.ferm(this):false;if(ev)ev.ok=ok;break}
  // stick: the next child is born bonded, and starts with fate = this cell's BX right now (asymmetric division).
  case 48:{this.stick=true;this.stickV=R[1];break}
  case 51:{const r=this.modReg(1);R[r]=this.fate;break}
  case 49:{if(W)W.unbond(this);break}
  case 50:{const r=this.modReg(1);let b=this.bonds,n=0;while(b){n+=b&1;b>>=1}R[r]=n;break}
  }
  if(adv)h[0]=(h[0]+1)%this.len;return null};

// ---------------- World ----------------
// Each cell: an organism (grid[i]), a corpse (corpse[i] > 0), or empty. Never both.
// Each cell also holds air: CO2[i] and O2[i].
function World(W,H,anc){W=W||P.W;H=H||P.H;this.W=W;this.H=H;const N=this.N=W*H;
  this.grid=new Array(N).fill(null);this.corpse=new Int32Array(N);this.CO2=new Int32Array(N).fill(P.CO2_0);this.O2=new Int32Array(N).fill(P.O2_0);
  this.update=0;this.births=0;this.aborts=0;this.deaths={age:0,energy:0,eaten:0,killed:0};this.hist=[];
  const c=Math.floor(H/2)*W+Math.floor(W/2);this.place(new Org(anc||ANC_PLANT),c,P.C_0,P.E_0,rnd(360));
  this.T0=this.totals()}
World.prototype.place=function(o,i,c,e,hue,phi){o.world=this;o.i=i;o.c=c;o.e=e;o.hue=hue;o.phi=phi==null?rnd(360):phi;o.born=this.update;o.bornU=this.update;this.grid[i]=o;return o};
World.prototype.at=function(i,dx,dy){let x=i%this.W+dx,y=((i/this.W)|0)+dy;if(P.WRAP){x=(x+this.W)%this.W;y=(y+this.H)%this.H}else if(x<0||y<0||x>=this.W||y>=this.H)return -1;return y*this.W+x};
World.prototype.cell=function(i,d){return this.at(i,DIRS[d][0],DIRS[d][1])};
World.prototype.facedIndex=function(o){return this.cell(o.i,o.face)};
World.prototype.faced=function(o){const j=this.facedIndex(o);return j<0?null:this.grid[j]};

// --- chemistry, called by instructions ---
// With SPEC on, photo, bite and scav each work only with chance fp or fb (see Org.boot), so generalists pay.
// Each shell point blocks SHBLK of the light: the light unit is spent, but the step fails.
World.prototype.photo=function(o){const i=o.i;if(o.lit<=0||this.CO2[i]<=0||o.c>=P.CMAX)return false;if(P.SPEC&&Math.random()>=o.fp)return false;
  if(o.arm>0&&Math.random()>=Math.pow(1-P.SHBLK,o.arm)){o.lit--;return false}
  o.lit--;this.CO2[i]--;this.O2[i]++;o.c++;o.cP++;o.e=Math.min(P.EMAX,o.e+P.EPHOTO);return true};
// Respiration does nothing when energy is already full, so carbon is never burned for nothing.
World.prototype.resp=function(o){const i=o.i;if(o.c<=1||this.O2[i]<=0||o.e>P.EMAX-P.ERESP)return false;
  this.O2[i]--;this.CO2[i]++;o.c--;o.e+=P.ERESP;return true};
// Lossy eating: of t carbon taken, the eater keeps about EFF of it; the rest is breathed off at once (C + O2 -> CO2,
// using O2 in the target's cell). If that cell runs out of O2, the leftover just isn't taken.
// A bite is sized to what the eater can digest: at most (room left) / EFF.
World.prototype.bitesize=function(o,avail,mx){return Math.max(0,Math.min(mx||P.BITE,avail,Math.ceil((P.CMAX-o.c)/P.EFF)))};
World.prototype.take=function(o,t,j){let g=Math.floor(t*P.EFF);if(Math.random()<t*P.EFF-g)g++;g=Math.max(0,Math.min(g,P.CMAX-o.c));const burn=Math.min(t-g,this.O2[j]);
  this.O2[j]-=burn;this.CO2[j]+=burn;o.c+=g;o.cB+=g;return g+burn};
// Lock and key: chance a bite works = (1 - differing bits of eater key and target signature / 8) ^ MATCHPOW.
const pop8=x=>{let n=0;while(x){n+=x&1;x>>=1}return n};
World.prototype.match=function(o,q){return Math.pow(1-pop8((o.key^q.sig)&255)/8,P.MATCHPOW)};
// bite: living organisms only. Costs EBITE per try. Misses on food skill or lock and key. The target is marked hurt, and
// each of its thorns costs the biter THIT. A shell point absorbs the bite (it breaks, nothing is taken). Otherwise the eater
// takes up to BITE carbon, sized to what it can digest (see bitesize, take). A full eater kills instead (costs EKILL): the
// prey becomes a corpse, and the eater's pending child may be born onto it.
World.prototype.bite=function(o){o.e-=P.EBITE;const j=this.facedIndex(o);if(j<0)return 0;
  const q=this.grid[j];if(!q||q===o||!P.PRED)return 0;if(P.SPEC&&Math.random()>=o.fb)return 0;if(Math.random()>=this.match(o,q))return 0;
  q.hurtU=this.update;o.e-=P.THIT*q.thorn;
  if(q.arm>0){q.arm--;return 0}
  if(o.c>=P.CMAX){o.e-=P.EKILL;this.die(q,'killed');this.place2(o);return 0}
  const t=this.take(o,this.bitesize(o,q.c),j);q.c-=t;if(q.c<=0){this.unbondAll(q);this.grid[j]=null;q.dead=true;this.deaths.eaten++;this.place2(o)}return t};
// coat: spend ESHELL of your own energy to give the faced organism one shell point.
World.prototype.coat=function(o){const q=this.faced(o);if(!q||q.arm>=P.AMAX||o.e<=P.ESHELL)return false;o.e-=P.ESHELL;q.arm++;return true};
// pump: spend EPUMP to pull up to PUMPN units of CO2 (or O2 with a nop-C modifier) from the faced cell into its own.
World.prototype.pump=function(o,ox){const j=this.facedIndex(o);if(j<0||o.e<=P.EPUMP)return false;o.e-=P.EPUMP;const A=ox?this.O2:this.CO2;
  const t=Math.min(P.PUMPN,A[j]);A[j]-=t;A[o.i]+=t;return t>0};
// ferm: fermentation. Burn one body carbon with no O2 for EFERM energy. The carbon is dumped as waste (corpse carbon)
// into a random neighbouring cell with no organism. With no such cell, nothing happens.
World.prototype.ferm=function(o){if(o.c<=1||o.e>P.EMAX-P.EFERM)return false;let j=-1,n=0;
  for(let d=0;d<8;d++){const k=this.cell(o.i,d);if(k>=0&&!this.grid[k]&&Math.random()*(++n)<1)j=k}
  if(j<0)return false;o.c--;this.corpse[j]++;o.e+=P.EFERM;return true};
// Bonds. o.bonds is an 8-bit mask over DIRS; a bond is always recorded on both cells (bit d here, bit d+4 there).
// Body id: a stable name for a body, for display. A cell adopts its partner's id when it bonds; a fresh pair takes the first cell's uid.
World.prototype.link=function(a,d,b){a.bonds|=1<<d;b.bonds|=1<<((d+4)%8);if(!a.bid)a.bid=b.bid||a.uid;if(!b.bid)b.bid=a.bid};
World.prototype.dirTo=function(i,j){for(let d=0;d<8;d++)if(this.cell(i,d)===j)return d;return -1};
// Bonds form only at birth: a child born after stick is bonded to its parent. Separate organisms never bond.
// unbond: break the bond with the faced cell, if any.
World.prototype.unbond=function(o){if(!(o.bonds>>o.face&1))return;o.bonds&=~(1<<o.face);const q=this.faced(o);if(q)q.bonds&=~(1<<((o.face+4)%8))};
// Remove every bond of an organism that leaves the grid.
World.prototype.unbondAll=function(o){if(!o.bonds)return;for(let d=0;d<8;d++)if(o.bonds>>d&1){const k=this.cell(o.i,d),q=k<0?null:this.grid[k];if(q)q.bonds&=~(1<<((d+4)%8))}o.bonds=0};
// Sharing: each update, energy flows along every bond from the fuller cell to the emptier one (SHARE of the difference).
World.prototype.share=function(){const G=this.grid;for(let i=0;i<this.N;i++){const o=G[i];if(!o||!o.bonds)continue;
  for(let d=0;d<4;d++)if(o.bonds>>d&1){const k=this.cell(i,d),q=k<0?null:G[k];if(!q)continue;const f=(o.e-q.e)*P.SHARE;o.e-=f;q.e+=f}}};
// Bodies: connected groups of bonded cells. Returns a label per cell (the smallest uid in its body, or 0 for single cells).
World.prototype.bodies=function(){const G=this.grid,N=this.N,lab=new Float64Array(N),seen=new Uint8Array(N);let nb=0,cells=0,big=0;const st=[],sizes=[];
  for(let i=0;i<N;i++){const o=G[i];if(!o||!o.bonds||seen[i])continue;st.length=0;st.push(i);seen[i]=1;const mem=[];let mn=Infinity;
    while(st.length){const a=st.pop();mem.push(a);const oa=G[a];if(oa.uid<mn)mn=oa.uid;for(let d=0;d<8;d++)if(oa.bonds>>d&1){const k=this.cell(a,d);if(k>=0&&G[k]&&!seen[k]){seen[k]=1;st.push(k)}}}
    if(mem.length>1){nb++;cells+=mem.length;sizes.push(mem.length);if(mem.length>big)big=mem.length;for(const a of mem)lab[a]=mn}}
  return {lab,nb,cells,big,med:median(sizes)}};
World.prototype.shell=function(o){if(o.arm>=P.AMAX||o.e<=P.ESHELL)return false;o.e-=P.ESHELL;o.arm++;return true};
World.prototype.look=function(o){const j=this.facedIndex(o);if(j<0)return 3;if(this.grid[j])return 1;if(this.corpse[j]>0)return 2;return 0};
World.prototype.kin=function(o){const j=this.facedIndex(o),q=j<0?null:this.grid[j];if(!q)return -1;return Math.round(100*jac(o.kmers(),q.kmers()))};

World.prototype.die=function(o,why){if(o.dead)return;this.unbondAll(o);o.dead=true;this.grid[o.i]=null;this.corpse[o.i]+=o.c;this.deaths[why]++};

// Gestation. A finished copy is held as the parent's pending child (one slot; a newer copy replaces it, wasting the old one).
// The child is placed when a free neighbour exists: at the start of the parent's turn, right after it copies, kills or moves.
// Free means empty or a corpse. The faced cell is used if free, else a random free neighbour.
// The baby takes half the parent's carbon and energy, plus the corpse's carbon up to CMAX (the rest rots at once).
World.prototype.birth=function(o,g){if(o.pend)this.aborts++;o.pend=g;return this.place2(o)};
World.prototype.place2=function(o){if(!o.pend||o.dead||o.c<P.CDIV||o.e<=0)return null;const i=o.i;let j=-1;
  if(o.far){const dx=DIRS[o.face][0],dy=DIRS[o.face][1];for(let k=P.FAR;k>=2&&j<0;k--){const t=this.at(i,dx*k,dy*k);if(t>=0&&!this.grid[t])j=t}}
  const f=this.facedIndex(o);if(j<0&&f>=0&&!this.grid[f])j=f;
  else if(j<0){let n=0;for(let d=0;d<8;d++){const k=this.cell(i,d);if(k>=0&&!this.grid[k]&&Math.random()*(++n)<1)j=k}}
  if(j<0)return null;const g=o.pend;o.pend=null;o.far=false;
  const half=Math.floor(o.c/2),eh=o.e/2;o.c-=half;o.e-=eh;
  // The baby absorbs corpse carbon up to CMAX. The rest rots at once (C + O2 -> CO2) while local O2 lasts; any left after that the baby keeps.
  let left=this.corpse[j];this.corpse[j]=0;let extra=Math.min(left,Math.max(0,P.CMAX-half));left-=extra;
  const burn=Math.min(left,this.O2[j]);this.O2[j]-=burn;this.CO2[j]+=burn;extra+=left-burn;
  const kid=new Org(g);const mut=g!==o.g;
  kid.mu=P.MUEVO?Math.min(P.MUMAX,Math.max(P.MUMIN,o.mu*Math.exp(P.MUSTEP*gauss()))):P.MU;
  const dr=()=>mut?(Math.random()-0.5)*2*P.HSTEP:0;this.place(kid,j,half+extra,eh,(o.hue+dr()+360)%360,(o.phi+dr()+360)%360);
  // Signature and key are 8-bit genes: copied at birth, each bit flipping with chance PBIT.
  const flip=x=>{for(let b=0;b<8;b++)if(Math.random()<P.PBIT)x^=1<<b;return x};
  kid.face=rnd(8);kid.sig=flip(o.sig);kid.key=flip(o.key);o.kids++;
  // A stuck child bonds to its parent and to every neighbour already in the same body (same body id), so a body is a
  // mesh rather than a family tree, and one death does not split it.
  if(o.stick){o.stick=false;kid.fate=o.stickV;const d=this.dirTo(i,j);if(d>=0){this.link(o,d,kid);
    if(P.MESH)for(let e=0;e<8;e++){if(kid.bonds>>e&1)continue;const k=this.cell(j,e),q=k<0?null:this.grid[k];if(q&&q.bonds&&q.bid===kid.bid)this.link(kid,e,q)}}}this.births++;return kid};

// Rot: each corpse cell loses one carbon per update with probability ROT, if there is O2 to burn it with.
World.prototype.rot=function(){const C=this.corpse,O=this.O2,X=this.CO2;for(let i=0;i<this.N;i++)if(C[i]>0&&O[i]>0&&Math.random()<P.ROT){C[i]--;O[i]--;X[i]++}};
// Air spreads between each cell and its right and lower neighbours. The flow is (difference)/DIFF, rounded at random so
// small gradients still even out. Every unit that leaves one cell arrives in the other, so totals are exact.
World.prototype.diffuse=function(a){const W=this.W,H=this.H,D=P.DIFF;
  const flow=(i,j)=>{const d=a[i]-a[j];if(!d)return;const m=Math.abs(d);let f=Math.floor(m/D);if(Math.random()<(m%D)/D)f++;if(!f)return;if(d>0){a[i]-=f;a[j]+=f}else{a[i]+=f;a[j]-=f}};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;
    if(x+1<W)flow(i,i+1);else if(P.WRAP)flow(i,y*W);
    if(y+1<H)flow(i,i+W);else if(P.WRAP)flow(i,x)}};

World.prototype.step=function(){const G=this.grid,u=this.update;
  // Predators arrive on their own at update PREDAT (if predation is on): one per 500 cells, at least 5.
  if(P.PRED&&P.PREDAT>0&&u===P.PREDAT)this.drop(ANC_PRED,Math.max(5,Math.round(this.N/500)));const order=[];for(let i=0;i<this.N;i++)if(G[i])order.push(G[i]);
  for(let k=order.length-1;k>0;k--){const j=rnd(k+1);const t=order[k];order[k]=order[j];order[j]=t}
  for(const o of order){if(o.dead||o.born===u)continue;
    // Shading: every SHADE living neighbours take one light unit away, down to 1.
    let nb=0;if(P.SHADE>0)for(let d=0;d<8;d++){const k=this.cell(o.i,d);if(k>=0&&G[k])nb++}
    o.lit=P.SHADE>0?Math.max(1,P.LIGHT-Math.floor(nb/P.SHADE)):P.LIGHT;o.life++;o.e-=P.UPK+P.UPKC*o.c+P.UPKQ*(o.arm*o.arm+o.thorn*o.thorn)+P.UPKB*pc8(o.bonds)+P.UPKL*o.g.length;
    if(o.life>P.LIFE){this.die(o,'age');continue}
    if(o.pend)this.place2(o);
    for(let s=0;s<P.SLICE;s++){o.e-=P.EINST;if(o.e<=0||o.dead)break;const g=o.step(null);if(g)this.birth(o,g)}
    if(!o.dead&&o.e<=0)this.die(o,'energy')}
  this.share();this.rot();this.diffuse(this.CO2);this.diffuse(this.O2);this.update++;
  if(P.CHECK){const t=this.totals();if(t.O!==this.T0.O||t.C!==this.T0.C)throw new Error('conservation broken at update '+this.update+': '+JSON.stringify(t)+' vs '+JSON.stringify(this.T0))}};

// Add n copies of a genome on random cells, replacing whatever is there. Each new organism takes the cell's carbon
// (from the organism or corpse it replaces) and tops up to C_0 from local CO2 (CO2 -> body, O2 freed). Conservation holds.
World.prototype.drop=function(g,n){let put=0;const bh=rnd(360),bp=rnd(360);for(let tries=0;put<n&&tries<n*50;tries++){const i=rnd(this.N);
  let c=this.corpse[i];this.corpse[i]=0;const q=this.grid[i];if(q){this.unbondAll(q);c+=q.c;q.dead=true;this.grid[i]=null}
  const add=Math.max(0,Math.min(P.C_0-c,this.CO2[i]));this.CO2[i]-=add;this.O2[i]+=add;c+=add;
  if(c<1){this.corpse[i]=c;continue}this.place(new Org(g),i,c,P.E_0,bh,bp);put++}return put};

// Oxygen atoms are counted in pairs (one CO2 or one O2 = one pair). Carbon atoms in units.
World.prototype.totals=function(){let co2=0,o2=0,live=0,dead=0;for(let i=0;i<this.N;i++){co2+=this.CO2[i];o2+=this.O2[i];dead+=this.corpse[i];const o=this.grid[i];if(o)live+=o.c}
  return {CO2:co2,O2:o2,live,dead,O:co2+o2,C:co2+live+dead}};
const median=a=>{const n=a.length;if(!n)return 0;const b=Float64Array.from(a).sort();return n%2?b[n>>1]:(b[n/2-1]+b[n/2])/2};
// Diet bands: plant if under 10% of carbon came from bites, carnivore if over 90%, omnivore between. Unknown if no carbon gained yet.
World.prototype.stats=function(){let n=0,pl=0,om=0,ca=0,un=0,corpses=0,sh=0,th=0;const L=[],M=[],E=[];
  for(let i=0;i<this.N;i++){if(this.corpse[i]>0)corpses++;const o=this.grid[i];if(!o)continue;n++;if(o.arm>0)sh++;if(o.thorn>0)th++;L.push(o.g.length);M.push(o.mu);E.push(o.e);
    const d=o.diet();if(d<0)un++;else if(d<0.1)pl++;else if(d>0.9)ca++;else om++}
  const t=this.totals(),bd=this._bd=this.bodies();return {update:this.update,bodies:bd.nb,inBodies:bd.cells,bigBody:bd.big,medBody:bd.med,n,shelled:sh,thorny:th,plants:pl,omni:om,carni:ca,unknown:un,corpses,mlen:median(L),mmu:median(M),me:median(E),...t,births:this.births,aborts:this.aborts,deaths:{...this.deaths}}};

return {P,ALL,NAMES,LET,NI,OP,DIRS,Org,World,kmers,jac,ANC_PLANT,ANC_PRED,ANC_BODY};
})();

if(typeof module!=="undefined")module.exports=NATURE;
