var AV=(function(){
const NAMES="nop-A nop-B nop-C if-n-equ if-less if-label mov-head jmp-head get-head set-flow shift-r shift-l inc dec push pop swap-stk swap add sub nand h-copy h-alloc h-divide IO h-search rotate-r rotate-l census look set-tag send receive donate".split(" ");
const LET="abcdefghijklmnopqrstuvwxyzABCDEFGH",NI=LET.length;
const DIRS=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
const P={VERT:0.5,VIREVO:1,VSTEP:0.05,WRAP:1,FACEB:0,SPS:0.7,MUEVO:1,HSTEP:14,BOTCH:1,VIR:0.8,DUP:0.05,MU:0.01,INS:0.15,DEL:0.05,SLICE:30,AGE:20,W:30,H:30,LMIN:8,LMAX:300};
const M=0xFFFFFFFF;
const TASKS=[
 {id:"ECHO",v:1,n:1,f:(a)=>a,      d:"output an input unchanged"},
 {id:"NOT", v:1,n:1,f:(a)=>~a,     d:"flip every bit of an input"},
 {id:"NAND",v:1,n:2,f:(a,b)=>~(a&b),d:"NOT (a AND b)"},
 {id:"AND", v:2,n:2,f:(a,b)=>a&b,  d:"a AND b"},
 {id:"ORN", v:2,n:2,f:(a,b)=>a|~b, d:"a OR (NOT b)"},
 {id:"OR",  v:3,n:2,f:(a,b)=>a|b,  d:"a OR b"},
 {id:"ANDN",v:3,n:2,f:(a,b)=>a&~b, d:"a AND (NOT b)"},
 {id:"NOR", v:4,n:2,f:(a,b)=>~(a|b),d:"NOT (a OR b)"},
 {id:"XOR", v:4,n:2,f:(a,b)=>a^b,  d:"a XOR b: bits that differ"},
 {id:"EQU", v:5,n:2,f:(a,b)=>~(a^b),d:"NOT XOR: bits that match"},
 {id:"MUX", v:6,n:3,f:(a,b,c)=>(a&b)|(~a&c),d:"if a then b else c, bit by bit"},
 {id:"MAJ", v:7,n:3,f:(a,b,c)=>(a&b)|(a&c)|(b&c),d:"majority: at least two of a, b, c"},
 {id:"XOR3",v:8,n:3,f:(a,b,c)=>a^b^c,d:"parity: an odd number of a, b, c"}];
const NT=TASKS.length;
const PERM={1:[[0],[1],[2]],2:[[0,1],[1,0],[0,2],[2,0],[1,2],[2,1]],3:[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]};
const rnd=n=>Math.floor(Math.random()*n);
function gauss(){let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
function newInputs(){return [((15<<24)|rnd(1<<24))>>>0,((51<<24)|rnd(1<<24))>>>0,((85<<24)|rnd(1<<24))>>>0]}
function checkTasks(o,buf,done,out){o=o>>>0;const k=buf.length;
  for(let t=0;t<NT;t++){if(done[t])continue;const T=TASKS[t];if(T.n>k)continue;
    for(const p of PERM[T.n]){if(p.some(i=>i>=k))continue;if(((T.f(buf[p[0]],buf[p[1]],buf[p[2]]))>>>0)===o){done[t]=1;if(out)out.push(t);break}}}}
function kmers(g){const s=new Set();for(let i=0;i+2<g.length;i++)s.add(g.charCodeAt(i)*16384+g.charCodeAt(i+1)*128+g.charCodeAt(i+2));return s}
function jac(a,b){let n=0;const [x,y]=a.size<b.size?[a,b]:[b,a];for(const k of x)if(y.has(k))n++;const u=a.size+b.size-n;return u?n/u:1}
function Org(g,merit){this.g=g;this.merit=merit||g.length;this.gest=0;this.fit=0;this.face=rnd(8);this.tag=0;this.bank=0;this.inbox=[];this.world=null;this.i=-1;this.uid=++Org.n;this.boot()}
Org.n=0;
Org.prototype.boot=function(){const g=this.g;this.mem=new Uint8Array(g.length*3+4);for(let i=0;i<g.length;i++)this.mem[i]=LET.indexOf(g[i]);
  this.len=g.length;this.L0=g.length;this.alloc=false;this.R=[0,0,0];this.h=[0,0,0,0];this.st=[[],[]];this.act=0;this.rl=[];
  this.ex=new Uint8Array(g.length);this.inp=newInputs();this.ii=0;this.buf=[];this.done=new Uint8Array(NT);this.age=0;this.copied=0;this.out=null;this.credit=0};
Org.prototype.at=function(p){return this.mem[((p%this.len)+this.len)%this.len]};
Org.prototype.use=function(p){if(p<this.L0)this.ex[p]=1};
Org.prototype.modReg=function(d){const n=this.at(this.h[0]+1);if(n<3){this.h[0]=(this.h[0]+1)%this.len;this.use(this.h[0]);return n}return d};
Org.prototype.modHead=function(d){const n=this.at(this.h[0]+1);if(n<3){this.h[0]=(this.h[0]+1)%this.len;this.use(this.h[0]);return n}return d};
Org.prototype.label=function(){const l=[];while(l.length<10&&this.at(this.h[0]+1)<3){this.h[0]=(this.h[0]+1)%this.len;this.use(this.h[0]);l.push(this.at(this.h[0]))}return l};
// one instruction; returns child genome string on successful divide, else null
Org.prototype.step=function(ev){const h=this.h,R=this.R;let adv=true,child=null;const ip=h[0],op=this.mem[ip];this.age++;if(ip<this.L0)this.ex[ip]=1;
  switch(op){
  case 3:{const r=this.modReg(1);if(R[r]===R[(r+1)%3])h[0]=(h[0]+1)%this.len;break}
  case 4:{const r=this.modReg(1);if(!(R[r]<R[(r+1)%3]))h[0]=(h[0]+1)%this.len;break}
  case 5:{const l=this.label().map(c=>(c+1)%3);let ok;if(!l.length)ok=this.rl.length===0;else{ok=this.rl.length>=l.length;for(let i=0;ok&&i<l.length;i++)if(this.rl[this.rl.length-l.length+i]!==l[i])ok=false}
    if(!ok)h[0]=(h[0]+1)%this.len;if(ev)ev.cond=ok;break}
  case 6:{const k=this.modHead(0);h[k]=h[3];if(k===0)adv=false;break}
  case 7:{const k=this.modHead(0);h[k]=(((h[k]+R[2])%this.len)+this.len)%this.len;break}
  case 8:{const k=this.modHead(0);R[2]=h[k];break}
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
  case 21:{let x=this.at(h[1]);const w=((h[2]%this.len)+this.len)%this.len;
    if(Math.random()<(P.MUEVO&&this.mu!=null?this.mu:P.MU)){x=rnd(NI);if(ev)ev.mut=true}
    this.mem[w]=x;if(x<3)this.rl.push(x);else this.rl=[];if(this.rl.length>10)this.rl.shift();
    h[1]=(h[1]+1)%this.len;h[2]=(h[2]+1)%this.len;this.copied++;break}
  case 22:{if(!this.alloc){this.alloc=true;R[0]=this.len;const add=Math.min(this.len*2,this.mem.length-this.len);this.len+=add;for(let i=this.len-add;i<this.len;i++)this.mem[i]=0}break}
  case 23:{if(!this.alloc)break;const rd=h[1],wr=h[2]===0?this.len:h[2],cs=P.BOTCH?this.L0:rd,cl=wr-cs;
    const cap=P.LMAX;
    if(rd>=P.LMIN&&cl>=P.LMIN&&cl>=this.L0*0.5&&cl<=this.L0*2&&cl<=Math.max(cap,this.L0)&&(P.BOTCH?(rd>=this.L0*0.5&&rd<=this.L0&&wr>this.L0):rd===this.L0)&&this.copied>=cl*0.5){
      let c="";for(let i=cs;i<wr;i++)c+=LET[this.mem[i]];
      if(Math.random()<P.INS&&c.length<cap){const p=rnd(c.length+1);c=c.slice(0,p)+LET[rnd(NI)]+c.slice(p)}
      if(Math.random()<P.DUP){const k=3+rnd(8),a0=rnd(Math.max(1,c.length-k)),seg=c.substr(a0,k);if(c.length+seg.length<=cap){const q=rnd(c.length+1);c=c.slice(0,q)+seg+c.slice(q)}}
      if(Math.random()<P.DEL&&c.length>P.LMIN){const p=rnd(c.length);c=c.slice(0,p)+c.slice(p+1)}
      let pg="";for(let i=0;i<this.L0;i++)pg+=LET[this.mem[i]];
      let bonus=0;for(let t=0;t<NT;t++)if(this.done[t])bonus+=TASKS[t].v;
      const gest=this.age;this.lastDone=this.done;this.g=pg;let used=0;for(let i=0;i<this.L0;i++)used+=this.ex[i];this.used=Math.max(1,used);this.merit=this.used*Math.pow(2,bonus);this.gest=gest;this.fit=this.merit/gest;
      child=c;const keepCredit=this.credit;this.boot();this.credit=keepCredit;if(ev)ev.divide=true;return child}
    if(ev)ev.fail=true;break}
  case 24:{const r=this.modReg(1);const o=R[r];if(ev){ev.out=o>>>0;ev.hits=[]}checkTasks(o,this.buf,this.done,ev?ev.hits:null);
    const v=this.inp[this.ii%3];this.ii++;this.buf.push(v);if(this.buf.length>3)this.buf.shift();R[r]=v|0;if(ev)ev.inp=v;break}
  case 25:{const lab=this.label();if(!lab.length){h[3]=(h[0]+1)%this.len;R[1]=0;R[2]=0}
    else{const cl=lab.map(c=>(c+1)%3);let found=-1;for(let k=1;k<=this.len&&found<0;k++){const q=h[0]+k;let ok=true;for(let i=0;i<cl.length;i++)if(this.at(q+i)!==cl[i]){ok=false;break}if(ok)found=(q+cl.length-1)%this.len}
      if(found>=0)for(let i=0;i<cl.length;i++)this.use(((found-i)%this.len+this.len)%this.len);if(found<0)found=h[0];R[1]=(((found-h[0])%this.len)+this.len)%this.len;R[2]=lab.length;h[3]=(found+1)%this.len}break}
  case 26:{this.face=(this.face+1)%8;break}
  case 27:{this.face=(this.face+7)%8;break}
  case 28:{const r=this.modReg(1);R[r]=this.world?this.world.census(this):0;break}
  case 29:{const r=this.modReg(1);const q=this.world?this.world.faced(this):null;R[r]=q?q.tag:-1;break}
  case 30:{const r=this.modReg(1);this.tag=R[r]&255;break}
  case 31:{const r=this.modReg(1);const q=this.world?this.world.faced(this):null;if(q){q.inbox.push(R[r]);if(q.inbox.length>4)q.inbox.shift()}break}
  case 32:{const r=this.modReg(1);R[r]=this.inbox.length?this.inbox.shift():0;break}
  case 33:{const q=this.world?this.world.faced(this):null;if(q&&q!==this&&this.credit>0){q.bank=Math.min(q.bank+this.credit,50*P.SLICE);this.credit=0;if(ev)ev.donate=true}break}
  }
  if(adv)h[0]=(h[0]+1)%this.len;return null};
function World(W,H,anc){this.W=W;this.H=H;this.N=W*H;this.grid=new Array(this.N).fill(null);this.update=0;this.births=0;this.infections=0;this.R={};
  const c=Math.floor(H/2)*W+Math.floor(W/2);this.grid[c]=new Org(anc);this.grid[c].hue=rnd(360);this.grid[c].phi=rnd(360);this.grid[c].clade=0;this.grid[c].bornU=0;this.grid[c].mu=P.MU;this.clades=new Map([[0,{p:-1,born:0,gain:0,loss:0,hue:this.grid[c].hue,phi:this.grid[c].phi}]]);this.nextClade=1;this.grid[c].sp=0;this.grid[c].world=this;this.grid[c].i=c;this.species=new Map([[0,{p:-1,born:0,hue:this.grid[c].hue,phi:this.grid[c].phi,len:anc.length}]]);this.nextSp=1;this.spU=-1}
World.prototype.at=function(i,dx,dy){let x=i%this.W+dx,y=((i/this.W)|0)+dy;if(P.WRAP){x=(x+this.W)%this.W;y=(y+this.H)%this.H}else if(x<0||y<0||x>=this.W||y>=this.H)return -1;return y*this.W+x};
World.prototype.cell=function(i,d){return this.at(i,DIRS[d][0],DIRS[d][1])};
World.prototype.facedIndex=function(o){return this.cell(o.i,o.face)};
World.prototype.faced=function(o){const j=this.facedIndex(o);return j<0?null:this.grid[j]};
World.prototype.census=function(o){let n=0;for(let d=0;d<8;d++){const j=this.cell(o.i,d),q=j<0?null:this.grid[j];if(q&&q.tag===o.tag)n++}return n};
World.prototype.neighbor=function(i){const em=[],all=[];for(let d=0;d<8;d++){const j=this.cell(i,d);if(j<0)continue;all.push(j);if(!this.grid[j])em.push(j)}return em.length?em[rnd(em.length)]:all[rnd(all.length)]};
World.prototype.step=function(){const G=this.grid;let sm=0,n=0;for(const o of G)if(o){sm+=o.merit;n++}
  if(!n)return;const mm=sm/n;this.mm=mm;const order=[];for(let i=0;i<this.N;i++)if(G[i])order.push(i);
  for(let k=order.length-1;k>0;k--){const j=rnd(k+1);[order[k],order[j]]=[order[j],order[k]]}
  for(const i of order){const o=G[i];if(!o||o.born===this.update)continue;let inc=P.SLICE*o.merit/mm;if(o.para){const v=P.VIREVO&&o.para.vir!=null?o.para.vir:P.VIR;o.para.credit+=inc*v;inc*=1-v}o.credit+=inc;if(o.bank>0){const b=Math.min(o.bank,P.SLICE);o.bank-=b;o.credit+=b}
    while(o.credit>=1&&G[i]===o){o.credit-=1;const ch=o.step(null);
      if(ch){let m=0;if(o.lastDone)for(let t=0;t<NT;t++)if(o.lastDone[t])m|=1<<t;if(m!==(o.lm||0)){const pm=o.lm||0;o.hist=(o.hist||[]).concat([[this.update,pm,m]]);if(o.hist.length>60)o.hist=o.hist.slice(-60);o.lm=m;const id=this.nextClade++;const ph=(this.clades.get(o.clade||0)||{hue:0}).hue;this.clades.set(id,{p:o.clade||0,born:this.update,gain:m&~pm,loss:pm&~m,hue:Math.round((ph+(Math.random()<.5?-1:1)*(20+rnd(26))+360)%360)});o.clade=id}
        o.kids=(o.kids||0)+1;this.rec(o,i);
        this.birth(ch,this.src(o),i,ch!==o.g)}
      else if(o.age>P.AGE*Math.max(o.L0,o.len/3)){G[i]=null;break}}
    const pa=G[i]===o?o.para:null;
    if(pa){while(pa.credit>=1&&o.para===pa){pa.credit-=1;const pc=pa.step(null);
      if(pc){let m=0;if(pa.lastDone)for(let t=0;t<NT;t++)if(pa.lastDone[t])m|=1<<t;pa.mask=m;this.inject(pc,i,m,pa)}
      else if(pa.age>P.AGE*Math.max(pa.L0,pa.len/3)){o.para=null;break}}}}
  this.update++;if(this.update%100===0)this.pruneSpecies()};
const tagMatch=(a,b)=>{let x=(a^b)&255,n=0;while(x){n+=x&1;x>>=1}return n<=1};
const maskOf=d=>{let m=0;if(d)for(let t=0;t<NT;t++)if(d[t])m|=1<<t;return m};
World.prototype.inject=function(c,i,m,pa){const j=this.cell(i,rnd(8)),h=j<0?null:this.grid[j];
  if(h&&!h.para&&tagMatch(pa?pa.tag:0,h.tag)){const np=new Org(c);np.mask=m;np.credit=0;np.born2=this.update;np.vir=P.VIREVO?Math.min(1,Math.max(0,(pa&&pa.vir!=null?pa.vir:P.VIR)+P.VSTEP*gauss())):P.VIR;np.phue=pa?pa.phue:0;h.para=np;this.infections++;if(pa){pa.inf=(pa.inf||0)+1;const R=this.R;if(!R.inf||pa.inf>R.inf.v)R.inf={v:pa.inf,g:pa.g,o:pa,i:i,u:this.update}}}};
World.prototype.seedParasites=function(g,n){let occ=[];this.grid.forEach((o,i)=>{if(o&&!o.para&&tagMatch(0,o.tag))occ.push(i)});for(let k=0;k<n&&occ.length;k++){const j=occ.splice(rnd(occ.length),1)[0];const np=new Org(g);np.mask=2;np.credit=0;np.vir=P.VIR;this.grid[j].para=np}};
World.prototype.src=function(o){return {merit:o.merit,fit:o.fit,gest:o.gest,lastDone:o.lastDone,hist:o.hist,lm:o.lm,clade:o.clade||0,hue:o.hue||0,phi:o.phi||0,g:o.g,mu:o.mu!=null?o.mu:P.MU,sp:o.sp||0,face:o.face,para:o.para||null}};
World.prototype.birth=function(c,S,i,mut,hue){let j=P.FACEB&&S.face!=null?this.cell(i,S.face):this.neighbor(i);if(j<0)j=this.neighbor(i);const kid=new Org(c,S.merit);kid.world=this;kid.i=j;kid.fit=S.fit;kid.gest=S.gest;kid.lastDone=S.lastDone;kid.hist=S.hist;kid.lm=S.lm;kid.born=this.update;kid.bornU=this.update;kid.clade=S.clade;kid.mu=P.MUEVO?Math.min(0.05,Math.max(0.001,S.mu*Math.exp(0.2*gauss()))):P.MU;
  kid.hue=(((hue!=null?hue:S.hue)+(mut?(Math.random()-0.5)*2*P.HSTEP:0))+360)%360;kid.phi=((S.phi+(mut?(Math.random()-0.5)*2*P.HSTEP:0))+360)%360;kid.sp=S.sp;
  if(S.para&&P.VERT>0&&Math.random()<P.VERT){const pp=S.para,np=new Org(pp.g);np.mask=pp.mask;np.credit=0;np.vir=pp.vir;np.tag=pp.tag;np.phue=pp.phue;kid.para=np}
  this.grid[j]=kid;this.births++};
World.prototype.rec=function(o,i){const R=this.R,u=this.update,lv=maskOf(o.lastDone),L=o.g.length;let d=0;for(let t=0;t<NT;t++)if(lv>>t&1)d+=TASKS[t].v;
  const put=(k,v,better)=>{if(!R[k]||better(v,R[k].v))R[k]={v,g:o.g,o,i,u}};
  put('kids',o.kids,(a,b)=>a>b);put('fast',o.gest,(a,b)=>a<b);put('lvl',d,(a,b)=>a>b);put('long',L,(a,b)=>a>b);put('short',L,(a,b)=>a<b)};
World.prototype.records=function(){const R=this.R,u=this.update;
  for(let i=0;i<this.N;i++){const o=this.grid[i];if(o){const a=u-(o.bornU||0);if(!R.old||a>R.old.v)R.old={v:a,g:o.g,o,i,u}}}
  const out={};for(const k in R){const r=R[k];let alive=-1;if(r.o){if(k==='inf'){for(let i=0;i<this.N;i++)if(this.grid[i]&&this.grid[i].para===r.o){alive=i;break}}else{if(this.grid[r.i]===r.o)alive=r.i;else for(let i=0;i<this.N;i++)if(this.grid[i]===r.o){alive=i;break}}}
    out[k]={v:r.v,g:r.g,alive,u:r.u}}return out};
World.prototype.pruneSpecies=function(){const keep=new Set();for(const o of this.grid)if(o){let x=o.sp||0;while(x>=0&&!keep.has(x)){keep.add(x);const s=this.species.get(x);x=s?s.p:-1}}for(const id of [...this.species.keys()])if(!keep.has(id))this.species.delete(id)};
// identity = 1 - edit distance / longer length; true when identity >= s. Banded: gives up past k edits.
function similar(a,b,s){const n=a.length,m=b.length,L=Math.max(n,m),k=Math.floor((1-s)*L+1e-9);if(Math.abs(n-m)>k)return false;
  let prev=new Int32Array(m+1),cur=new Int32Array(m+1);const BIG=1e9;for(let j=0;j<=m;j++)prev[j]=j<=k?j:BIG;
  for(let i=1;i<=n;i++){const lo=Math.max(1,i-k),hi=Math.min(m,i+k);cur.fill(BIG);cur[0]=i<=k?i:BIG;let best=cur[0];const ai=a.charCodeAt(i-1);
    for(let j=lo;j<=hi;j++){let v=prev[j-1]+(ai===b.charCodeAt(j-1)?0:1);if(prev[j]+1<v)v=prev[j]+1;if(cur[j-1]+1<v)v=cur[j-1]+1;cur[j]=v;if(v<best)best=v}
    if(best>k)return false;const t=prev;prev=cur;cur=t}return prev[m]<=k}
// Species = connected clusters over the whole dish: organisms in touching cells are linked when at least SPS identical,
// and identical genomes anywhere are linked. A species is a connected set. Each cluster keeps the label most of its members
// already carried (labels are inherited at birth); a part that splits off founds a new species.
// The pass is sliced: spStep(ms, start) does at most ms of work and returns the result only when a pass finishes.
// Each organism caches its similarity to each forward neighbour; genomes never change during a life, so the cache is exact.
World.prototype.spStep=function(ms,start){if(!this.sp){if(!start)return null;this.sp={y:0,par:new Map(),first:new Map()}}
  const S=this.sp,G=this.grid,W=this.W,par=S.par,find=x=>{let r=x,p;while((p=par.get(r))!==undefined&&p!==r)r=p;let c=x;while(c!==r){const n=par.get(c);par.set(c,r);c=n}return r},
    uni=(a,b)=>{const ra=find(a),rb=find(b);if(ra!==rb)par.set(ra,rb)};const tEnd=Date.now()+ms,NB=[[1,0],[0,1],[1,1],[-1,1]];
  while(S.y<this.H&&Date.now()<tEnd){const y=S.y++;for(let x=0;x<W;x++){const i=y*W+x,o=G[i];if(!o)continue;const f=S.first.get(o.g);if(f===undefined)S.first.set(o.g,o.uid);else uni(o.uid,f);
    if(!o.nq||o.nsps!==P.SPS){o.nq=[null,null,null,null];o.nok=[0,0,0,0];o.nsps=P.SPS}
    for(let k=0;k<4;k++){const j=this.at(i,NB[k][0],NB[k][1]),q=j<0?null:G[j];if(!q)continue;
      if(o.nq[k]!==q){o.nq[k]=q;o.nok[k]=q.g===o.g||similar(o.g,q.g,P.SPS)?1:0}if(o.nok[k])uni(o.uid,q.uid)}}}
  if(S.y<this.H)return null;this.sp=null;
  const cl=new Map();let n=0;for(const o of G)if(o){n++;const r=find(o.uid);if(!cl.has(r))cl.set(r,[]);cl.get(r).push(o)}if(!n)return null;
  const groups=[...cl.values()].sort((x,y)=>y.length-x.length),claimed=new Set(),out=new Map();
  for(const mem of groups){const v=new Map();for(const o of mem){const s=o.sp||0;v.set(s,(v.get(s)||0)+1)}const ranked=[...v].sort((x,y)=>y[1]-x[1]);
    let lab=-1;for(const [s] of ranked)if(!claimed.has(s)&&this.species.has(s)){lab=s;break}
    if(lab<0){let cx=0,cy=0,px=0,py=0;for(const o of mem){const h=(o.hue||0)*Math.PI/180,f=(o.phi||0)*Math.PI/180;cx+=Math.cos(h);cy+=Math.sin(h);px+=Math.cos(f);py+=Math.sin(f)}
      lab=this.nextSp++;const parent=this.species.has(ranked[0][0])?ranked[0][0]:0;
      this.species.set(lab,{p:parent,born:this.update,hue:(Math.atan2(cy,cx)*180/Math.PI+360)%360,phi:(Math.atan2(py,px)*180/Math.PI+360)%360,len:mem[0].g.length})}
    claimed.add(lab);for(const o of mem)o.sp=lab;out.set(lab,mem.length)}
  this.spU=this.update;return {n,out}};
World.prototype.speciate=function(){this.sp=null;return this.spStep(1e12,true)};
// species shares for the chart: species with >= 1% of the sample are listed; the rest are summed as rare (id -1)
World.prototype.speciesSample=function(){return this.spFormat(this.speciate())};
World.prototype.spFormat=function(r){if(!r)return {n:0,list:[],info:[],total:0};
  const thr=Math.max(2,0.01*r.n),list=[];let rare=0;for(const [c,k] of r.out){if(k>=thr)list.push([c,k]);else rare+=k}if(rare)list.push([-1,rare]);
  const need=new Set();for(const [c] of list){let x=c;while(x>=0&&!need.has(x)){need.add(x);const s=this.species.get(x);x=s?s.p:-1}}
  const info=[];for(const c of need){const s=this.species.get(c);if(s)info.push([c,s.p,s.born,Math.round(s.hue),Math.round(s.phi),s.len])}
  return {n:r.n,list,info,total:r.out.size}};
World.prototype.cladeSample=function(){const cnt=new Map();let n=0;for(const o of this.grid)if(o){n++;const c=o.clade||0;cnt.set(c,(cnt.get(c)||0)+1)}
  const thr=Math.max(1,0.02*n),sig=new Set([0]);for(const [c,k] of cnt)if(k>=thr)sig.add(c);
  const agg=new Map();for(const [c,k] of cnt){let x=c;while(!sig.has(x)){const cl=this.clades.get(x);x=cl?cl.p:0;if(x<0){x=0;break}}agg.set(x,(agg.get(x)||0)+k)}
  const need=new Set();for(const c of agg.keys()){let x=c;while(x>=0&&!need.has(x)){need.add(x);const cl=this.clades.get(x);x=cl?cl.p:-1}}
  const info=[];for(const c of need){const cl=this.clades.get(c);if(cl)info.push([c,cl.p,cl.born,cl.gain,cl.loss,cl.hue])}
  return {n,list:[...agg],info}};
const median=a=>{const n=a.length;if(!n)return 0;const b=Float64Array.from(a).sort();return n%2?b[n>>1]:(b[n/2-1]+b[n/2])/2};
World.prototype.stats=function(){const AL=[],AS=[],AM=[],AF=[],AV=[];for(const o of this.grid)if(o){AL.push(o.g.length);if(o.para)AV.push(P.VIREVO&&o.para.vir!=null?o.para.vir:P.VIR);if(o.fit>0)AF.push(o.fit);let sc=0;if(o.lastDone)for(let t=0;t<NT;t++)if(o.lastDone[t])sc+=TASKS[t].v;AS.push(sc);AM.push(P.MUEVO&&o.mu!=null?o.mu:P.MU)}
  const med={mlen:median(AL),msc:median(AS),mmu:median(AM),mfit:median(AF),mvir:AV.length?median(AV):null};const G=this.grid;let n=0,f=0,l=0,g=0,gn=0,inf=0,pl=0,mus=0;const ptc=new Array(NT).fill(0);const tc=new Array(NT).fill(0);
  for(const o of G)if(o){n++;l+=o.g.length;mus+=P.MUEVO&&o.mu!=null?o.mu:P.MU;if(o.para){inf++;pl+=o.para.g.length;const pm=o.para.mask||0;for(let t=0;t<NT;t++)if(pm>>t&1)ptc[t]++}if(o.gest){f+=o.fit;g+=o.gest;gn++}if(o.lastDone)for(let t=0;t<NT;t++)if(o.lastDone[t])tc[t]++}
  return {...med,update:this.update,mu:n?mus/n:P.MU,n,fit:gn?f/gn:0,len:n?l/n:0,gest:gn?g/gn:0,tc,inf,plen:inf?pl/inf:0,ptc}};
return {P,NAMES,LET,NI,TASKS,tagMatch,Org,World,checkTasks,newInputs,kmers,jac,similar};
})();

if(typeof module!=="undefined")module.exports=AV;
