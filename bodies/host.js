// Runs the dish and answers the page. It lives in a worker thread, so a slow dish never freezes the screen.
// If workers aren't allowed, the page runs this same code itself.
function Host(send,later){const P=BD.P,CODE='GLSFEM';let w=new BD.World(),run=false,spd=6,was=0,owed=0,seen=0,sel=null,dirty=true,sentT=-1,lastHist=-1,rate=0,rt=0,rn=0;
  const now=()=>performance.now();
  // While the dish is on screen, the sim moves in step with the pictures: every picture gets the same number of ticks, so motion is even.
  // `cost` and `gapMs` are running averages of a tick's time and of the time between pictures. If the chosen speed needs more ticks than fit,
  // each picture gets as many as reliably do. That number changes only when the need for it lasts, so the dish slows down instead of stop-and-go.
  let live=false,cost=1,gapMs=16.7,per=1,lack=0,room=0,part=0;
  function advance(){const t=now(),gap=t-seen;if(gap<200)gapMs+=(gap-gapMs)*.05;if(!run||!w.n)return;
    const want=spd>6?1e9:spd*.06*gapMs,fits=Math.max(1,12/cost);
    if(fits<per){if(++lack>8){per=Math.max(1,Math.floor(fits*.95));lack=0}room=0}else{lack=0;if(fits>per*1.15+1){if(++room>30){per++;room=0}}else room=0}
    part=Math.min(part+want,Math.max(1,per)+1);const n=Math.min(per,Math.floor(part));part=Math.min(part-n,1);
    for(let i=0;i<n&&w.n;i++)w.step();if(n){const c=(now()-t)/n;cost+=(Math.min(c,cost*4)-cost)*.08;rn+=n}}
  function tick(){const t=now();if(live&&t-seen<1000){was=t;owed=0;if(t-rt>1000){rate=Math.round(rn*1000/(t-rt));rn=0;rt=t}later(tick,50);return}
    // stop working when the page has not asked for a picture for a second (it is hidden or closed)
    if(run&&w.n&&t-seen<1000){owed=Math.min(owed+Math.min(t-was,100)*.06*spd,spd>6?1e9:spd*8);was=t;const end=t+(spd>6?14:10);while(owed>=1&&w.n){owed--;w.step();rn++;if(now()>end)break}
      if(t-rt>1000){rate=Math.round(rn*1000/(t-rt));rn=0;rt=t}
      later(tick,spd>6||owed>=1?0:4)}
    else{was=t;rt=t;rn=0;owed=0;later(tick,60)}}
  function info(b,full){if(!b)return null;const o={id:b.id,dead:b.dead,n:b.dead?0:b.n,x:b.x,y:b.y,far:b.far,age:b.age,gen:b.gen,kids:b.rec.kids,gk:b.rec.gk,regrown:b.regrown,eats:b.eats,air:b.air>0,E:b.E,egg:b.egg,inc:b.inc,out:b.out,have:Uint8Array.from(b.c,i=>i>=0?1:0)};
    let c=0;for(const q of w.B)if(q.plan===b.plan||q.dna===b.dna)c++;o.same=c;if(full){o.dna=b.dna;o.mu=b.mu}return o}
  // a picture of the dish: cell positions, types, a value to color by, the links between cells, and the grazers
  function frame(m){const T=w.n,xy=new Float32Array(T*2),ty=new Uint8Array(T),line=m.mode==='line',tones=line?new Int32Array(w.B.length):null,val=m.mode==='cell'?null:line?new Uint16Array(T):new Uint8Array(T),ln=m.links?new Float32Array(T*12):null;let k=0,l=0,z=0;const x=w.x,y=w.y;
    for(const b of w.B){const c=b.c,pl=b.plan;let v=0;if(val)v=m.mode==='size'?Math.min(20,Math.round(Math.log2(b.n)/6*20)):m.mode==='fit'?Math.min(20,Math.round(Math.log2(1+b.rec.gk)/6*20)):z;if(line){const q=b.tint.map(v=>Math.round((v+1)*511.5));tones[z++]=q[0]<<20|q[1]<<10|q[2]}
      for(let j=0;j<c.length;j++){const i=c[j];if(i<0)continue;xy[k*2]=x[i];xy[k*2+1]=y[i];ty[k]=b.n===1?6:pl.T[j];if(val)val[k]=v;k++;
        if(ln)for(const o of pl[j].n)if(o<j&&c[o]>=0){ln[l++]=x[i];ln[l++]=y[i];ln[l++]=x[c[o]];ln[l++]=y[c[o]]}}}
    const g=new Float32Array(w.g.length*3);w.g.forEach((q,i)=>{g[i*3]=q.x;g[i*3+1]=q.y;g[i*3+2]=q.a});
    return{n:k,xy,ty,val,tones,ln:ln?ln.subarray(0,l).slice():null,g,mode:m.mode}}
  const pickers={fit:()=>best(o=>o.rec.gk),big:()=>best(o=>o.n),com:()=>{const c=new Map();for(const o of w.B)c.set(o.dna,(c.get(o.dna)||0)+1);let d,v=0;for(const[k,n]of c)if(n>v){v=n;d=k}return best(o=>o.dna===d?o.n:-1)}};
  function best(f){let b=null;for(const o of w.B)if(!b||f(o)>f(b))b=o;return b}
  function near(X,Y,r){let b=null,d=r*r;for(let i=0;i<w.top;i++)if(w.on[i]){const z=BD.miX(w.wx[i]-X)**2+BD.miY(w.wy[i]-Y)**2;if(z<d){d=z;b=w.own[i]}}return b}
  const act={
    set(m){Object.assign(P,m.P);w.setGraz();dirty=true},
    fresh(m){per=6;cost=1;if(m.walls){BD.setSize(m.walls.w*BD.WS);BD.setWalls(m.walls.g)}if(m.maze){BD.setSize(P.SIZE);BD.maze(m.maze)}w=new BD.World(undefined,m.dna);sel=null;lastHist=-1;dirty=true},
    // walls: a stretch drawn or erased, or a whole new set of them (undo and clear)
    wall(m){if(w.draw(m.x0,m.y0,m.x1,m.y1,m.r,m.on))dirty=true},
    walls(m){if(m.g&&m.g.length!==BD.WG.length)return;BD.setWalls(m.g);w.squash();dirty=true},
    run(m){run=m.on;spd=m.spd;was=now();rt=was;rn=0},
    pick(m){sel=pickers[m.how]();send({k:'picked',s:info(sel,true)})},
    tap(m){const b=near(m.x,m.y,m.r);if(b){sel=b;send({k:'picked',s:info(b,true)})}},
    // the page asks for one picture at a time, only when it has drawn the last one
    look(m){const on=m.tab==='dish'||m.tab==='org',t0=now();if(on&&live)advance();live=on;seen=t0;const o={k:'pic',t:w.t,n:w.n,rate,SX:BD.SX,SY:BD.SY,WRAP:P.WRAP};if(w.t===sentT&&!dirty&&!m.force){o.same=true;send(o);return}
      sentT=w.t;dirty=false;const out=[];o.s=w.stats();if(m.tab==='dish'){o.f=frame(m);out.push(o.f.xy.buffer,o.f.ty.buffer,o.f.g.buffer);if(o.f.val)out.push(o.f.val.buffer);if(o.f.tones)out.push(o.f.tones.buffer);if(o.f.ln)out.push(o.f.ln.buffer)}
      if(m.wv!==BD.wallV){o.wv=BD.wallV;o.walls={w:BD.WX,h:BD.WY,g:BD.WG.slice()}}
      if(sel)o.sel=info(sel);
      if(m.tab==='graphs'){o.hist=w.hist;const E=[1,2,4,8,16,32,64],q=E.map(()=>0);for(const b of w.B){let j=6;while(b.n<E[j])j--;q[j]++}o.sizes=q}
      send(o,out)}};
  later(tick,0);return m=>act[m.k](m)}
