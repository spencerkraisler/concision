// Each instruction does exactly its one step of chemistry or sensing. Carbon is conserved through every step.
const N=require('../engine.js');const P=N.P,L=N.LET,O=N.OP;let fails=0;const bad=m=>{fails++;console.log('FAIL',m)};
Object.assign(P,{EFF:1,CHECK:1,LIGHT:3,CMAX:12});
const near=(a,b)=>Math.abs(a-b)<1e-9;
// One organism at cell 12 of a 5x5 dish, facing cell 13. Every cell holds 5 free carbon.
const one=(name,setup)=>{const w=new N.World(5,5);for(let i=0;i<w.N;i++){w.grid[i]=null;w.F[i]=5}
  const o=w.place(new N.Org(L[O[name]]+'zzzzzzzz'),12,5,0,0);o.face=0;o.lit=P.LIGHT;if(setup)setup(w,o);w.T0=w.totals();o.step(null);w.T1=w.totals();
  if(w.T1.C!==w.T0.C)bad(name+' broke conservation');return {w,o}};
const prey=(w,c,g)=>w.place(new N.Org(g||'zzzzzzzz'),13,c,0,0);
{const {w,o}=one('photo');if(o.c!==6||w.F[12]!==4||o.lit!==2||o.diet!==1)bad('photo')}
{const {w,o}=one('photo',(w,o)=>{o.lit=0});if(o.c!==5||o.diet!==0)bad('photo without light')}
{const {w,o}=one('photo',(w,o)=>{w.F[12]=0});if(o.c!==5)bad('photo without free carbon')}
{const {w,o}=one('photo',(w,o)=>{o.c=P.CMAX});if(o.c!==P.CMAX||w.F[12]!==5)bad('photo at carbon cap')}
{const {w,o}=one('photo',(w,o)=>{o.diet=2});if(o.c!==5||w.F[12]!==5)bad('animal cannot photosynthesize')}
{const {w,o}=one('bite',(w)=>{prey(w,8)});if(o.c!==9||w.grid[13].c!==4||o.diet!==2||!near(o.debt,P.EBITE))bad('bite takes carbon')}
{const {w,o}=one('bite',(w,o)=>{o.diet=1;prey(w,8)});if(o.c!==5||w.grid[13].c!==8)bad('plant cannot bite')}
{const {w,o}=one('bite',(w,o)=>{o.c=P.CMAX;prey(w,8)});if(o.c!==P.CMAX-3||w.grid[13]||w.F[13]!==13||w.F[12]!==8||w.deaths.killed!==1||!near(o.debt,P.EBITE+P.EKILL-3)||o.diet!==2)bad('full bite kills')}
{const {w,o}=one('bite',(w,o)=>{const q=prey(w,8);q.arm=2});if(o.c!==5||w.grid[13].c!==8||w.grid[13].arm!==1||o.diet!==0)bad('shell absorbs bite')}
{const {w,o}=one('bite',(w,o)=>{o.c=P.CMAX;const q=prey(w,8);q.arm=1});if(!w.grid[13]||w.grid[13].arm!==0)bad('shell absorbs kill')}
{const {w,o}=one('bite',(w,o)=>{o.c=P.CMAX;o.pend='wycagcyDdCzvfcaxgab';prey(w,8)});const k=w.grid[13];if(!k||k===o||k.diet!==0||k.c!==Math.floor((P.CMAX-3)/2))bad('child born into the kill '+(k&&k.c))}
{const {w,o}=one('bite',(w)=>{prey(w,3)});if(o.c!==8||w.grid[13]!==null||w.deaths.eaten!==1)bad('bite eats prey')}
{const {w,o}=one('bite',(w,o)=>{const q=prey(w,3);const r=w.place(new N.Org('zzzzzzzz'),14,3,0,0);w.link(q,0,r)});if(o.c!==7||!w.grid[13]||w.grid[13].c!==1)bad('grazing: body cell kept at 1 carbon '+o.c)}
{P.PRED=0;const {w,o}=one('bite',(w)=>{prey(w,3)});P.PRED=1;if(o.c!==5||!w.grid[13])bad('bite with predation off')}
{P.EFF=0.5;const {w,o}=one('bite',(w)=>{prey(w,8)});P.EFF=1;if(o.c!==7||w.grid[13].c!==4||w.F[13]!==7)bad('lossy bite drops carbon')}
{const {w,o}=one('bite',(w,o)=>{const q=prey(w,8);q.thorn=2});if(w.grid[13].hurtU!==w.update||o.c!==9-4||w.F[12]!==9)bad('thorns and hurt '+o.c)}
{const {w,o}=one('bite',(w,o)=>{const q=prey(w,8);w.link(o,0,q)});if(o.c!==5||w.grid[13].c!==8)bad('bite on own body cell does nothing')}
{const {w,o}=one('bite',(w,o)=>{o.c=2;const q=prey(w,8);q.thorn=3});if(o.c!==0||w.grid[13].c!==8)bad('biter that cannot pay thorns starves before eating')}
{const {w,o}=one('shell');if(o.arm!==1||o.c!==3||w.F[12]!==7)bad('shell')}
{const {w,o}=one('shell',(w,o)=>{o.arm=P.AMAX});if(o.arm!==P.AMAX||o.c!==5)bad('shell at max')}
{const {w,o}=one('shell',(w,o)=>{o.c=2});if(o.arm!==0||o.c!==2)bad('shell too poor')}
{const {w,o}=one('coat',(w,o)=>{const q=prey(w,3);w.link(o,0,q)});if(w.grid[13].arm!==1||o.c!==3||o.arm!==0)bad('coat')}
{const {w,o}=one('coat',(w)=>{prey(w,3)});if(w.grid[13].arm!==0||o.c!==5)bad('coat on a stranger does nothing')}
{const {w,o}=one('thorn');if(o.thorn!==1||o.c!==3)bad('thorn')}
{const {w,o}=one('far');if(!o.far||o.c!==4)bad('far flag');o.pend='wycagcyBvfcaxgab';o.c=10;o.face=0;w.place2(o);const k=w.grid[14];if(!k||k===o||o.far||w.grid[13])bad('far child lands 2 away')}
{const {w,o}=one('look',(w)=>{prey(w,3)});if(o.R[1]!==3)bad('look undecided')}
{const {w,o}=one('look',(w)=>{prey(w,3).diet=1});if(o.R[1]!==1)bad('look plant')}
{const {w,o}=one('look',(w)=>{prey(w,3).diet=2});if(o.R[1]!==2)bad('look animal')}
{const {w,o}=one('look',(w,o)=>{const q=prey(w,3);q.diet=1;w.link(o,0,q)});if(o.R[1]!==5)bad('look own body')}
{const {w,o}=one('look');if(o.R[1]!==0)bad('look empty')}
{const {w,o}=one('look',(w,o)=>{o.face=4;w.grid[12]=null;w.place(o,10,5,0,0);o.face=4});if(o.R[1]!==4)bad('look wall')}
{const {w,o}=one('kin',(w,o)=>{prey(w,3,o.g)});if(o.R[1]!==100)bad('kin clone '+o.R[1])}
{const {w,o}=one('kin');if(o.R[1]!==-1)bad('kin empty')}
{const {w,o}=one('self',(w,o)=>{o.diet=2});if(o.R[1]!==5||o.R[2]!==2)bad('self')}
{const {w,o}=one('soil',(w)=>{w.F[12]=7;w.F[13]=9});if(o.R[1]!==7||o.R[2]!==9)bad('soil')}
{const {w,o}=one('hurt',(w,o)=>{o.hurtU=w.update-2});if(o.R[1]!==1)bad('hurt recent')}
{const {w,o}=one('hurt');if(o.R[1]!==0)bad('hurt never')}
{const {w,o}=one('send',(w,o)=>{o.R[1]=42;prey(w,3)});if(w.grid[13].inbox[0]!==42)bad('send')}
{const {w,o}=one('recv',(w,o)=>{o.inbox=[7,8]});if(o.R[1]!==7||o.inbox.length!==1)bad('recv')}
{const {w,o}=one('unbond',(w,o)=>{const q=prey(w,3);w.link(o,0,q)});if(o.bonds||w.grid[13].bonds)bad('unbond')}
{const {w,o}=one('nbond',(w,o)=>{const q=prey(w,3);w.link(o,0,q);const r=w.place(new N.Org('zzzzzzzz'),7,3,0,0);w.link(o,6,r)});if(o.R[1]!==2)bad('nbond '+o.R[1])}
{const {w,o}=one('stick');if(!o.stick)bad('stick flag');o.pend='wycagcyBvfcaxgab';o.c=10;o.face=0;w.place2(o);const k=w.grid[13];if(!k||!(o.bonds&1)||!(k.bonds&(1<<4))||o.stick||k.c!==5||o.c!==5)bad('stick births bonded')}
{const {w,o}=one('stick',(w,o)=>{o.far=true});o.pend='wycagcyBvfcaxgab';o.c=10;o.face=0;w.place2(o);const k=w.grid[13];if(!k||!(o.bonds&1))bad('far does not waste stick')}
{const {w,o}=one('stick',(w,o)=>{o.R[1]=7});o.pend='wycagcyBvfcaxgab';o.c=10;o.face=0;w.place2(o);const k=w.grid[13];if(!k||k.fate!==7)bad('stick passes fate')}
{const {w,o}=one('fate',(w,o)=>{o.fate=5});if(o.R[1]!==5)bad('fate')}
// if-other: runs the next instruction only for a non-kin organism in front
{const run=(setup)=>{const w=new N.World(5,5);for(let i=0;i<w.N;i++){w.grid[i]=null;w.F[i]=5}const o=w.place(new N.Org(L[O['if-other']]+L[O.inc]+'zzzzzzzz'),12,5,0,0);o.face=0;setup(w,o);o.R[1]=0;o.step(null);o.step(null);return o.R[1]};
 if(run(()=>{})!==0)bad('if-other with nothing in front should skip');
 if(run((w,o)=>{w.place(new N.Org(o.g),13,3,0,0)})!==0)bad('if-other should skip a clone');
 if(run((w)=>{w.place(new N.Org(N.ANC_PLANT),13,3,0,0)})!==1)bad('if-other should run for a stranger')}
// spend: costs pile up as debt and burn whole carbon units into the cell's free carbon.
{const w=new N.World(5,5);for(let i=0;i<w.N;i++){w.grid[i]=null;w.F[i]=0}const o=w.place(new N.Org('zzzzzzzz'),12,3,0,0);w.spend(o,0.6);if(o.c!==3||!near(o.debt,0.6))bad('spend below one');w.spend(o,0.6);if(o.c!==2||w.F[12]!==1||!near(o.debt,0.2))bad('spend crosses one');w.spend(o,10);if(o.c!==0||w.F[12]!==3||!near(o.debt,8.2))bad('spend cannot go negative, unpaid debt stays '+o.debt)}
// trade-offs: thorns block light; resting halves next upkeep and blocks placing a child
{P.THBLK=1;const {w,o}=one('photo',(w,o)=>{o.thorn=1});P.THBLK=0.2;if(o.c!==5||o.lit!==2)bad('thorn blocks light')}
{const w=new N.World(5,5);for(let i=0;i<w.N;i++){w.grid[i]=null;w.F[i]=0}const o=w.place(new N.Org(L[O.rest]+'zzzzzzz'),12,8,0,0);o.born=-1;o.pend='wycagcyBvfcaxgab';o.c=8;
 o.rested=true;Object.assign(P,{EINST:0});const d0=o.debt;w.T0=w.totals();w.step();P.EINST=0.02;if(!near(o.debt+(8-o.c)-d0,P.UPK*P.RESTF)||!o.pend)bad('rest: half upkeep and no birth that update '+o.debt)}
{const w=new N.World(5,5);for(let i=0;i<w.N;i++){w.grid[i]=null;w.F[i]=0}const o=w.place(new N.Org('zzzzzzzz'),12,10,0,0);o.noBirthU=w.update;o.pend='wycagcyBvfcaxgab';if(w.place2(o))bad('a rested cell placed a child later in the same update')}
{const w=new N.World(11,3);if(w.lightAt(0)!==Math.round(P.LIGHT*1.5)||w.lightAt(10)!==Math.max(1,Math.round(P.LIGHT*0.5))||w.lightAt(5)!==P.LIGHT)bad('light gradient '+[w.lightAt(0),w.lightAt(5),w.lightAt(10)])}
{const w=new N.World(5,5);for(let i=0;i<w.N;i++)w.grid[i]=null;const a=w.place(new N.Org('zzzzzzzz'),12,5,0,0),b=w.place(new N.Org('zzzzzzzz'),13,5,0,0);a.diet=1;b.diet=2;b.thorn=1;w.link(a,0,b);const s=w.stats();if(s.maxTypes!==2||s.best[0].size!==2)bad('cell types per body '+s.maxTypes)}
// shading
{const w=new N.World(5,5);for(let i=0;i<w.N;i++)w.grid[i]=null;const o=w.place(new N.Org('zzzzzzzzz'),12,5,0,0);for(let d=0;d<8;d++)w.place(new N.Org('zzzzzzzz'),w.cell(12,d),3,0,0);w.T0=w.totals();o.born=-1;w.step();if(o.lit!==Math.max(1,P.LIGHT-Math.floor(8/P.SHADE)))bad('shading lit '+o.lit)}
{const w=new N.World(5,5);for(let i=0;i<w.N;i++)w.grid[i]=null;const o=w.place(new N.Org('zzzzzzzzz'),12,5,0,0);for(let d=0;d<8;d++){const q=w.place(new N.Org('zzzzzzzz'),w.cell(12,d),3,0,0);if(d%2===0)w.link(o,d,q)}w.T0=w.totals();o.born=-1;w.step();if(o.lit!==Math.max(1,P.LIGHT-Math.floor(4/P.SHADE)))bad('bonded neighbours do not shade, lit '+o.lit)}
// sharing: whole carbon units flow from fuller to emptier; death returns carbon and clears bonds
{const w=new N.World(5,5);for(let i=0;i<w.N;i++){w.grid[i]=null;w.F[i]=0}const a=w.place(new N.Org('zzzzzzzz'),12,12,0,0),b=w.place(new N.Org('zzzzzzzz'),13,4,0,0);w.link(a,0,b);w.share();if(a.c!==10||b.c!==6)bad('share '+a.c+' '+b.c);w.die(b,'age');if(a.bonds||w.F[13]!==6)bad('death returns carbon and clears bond')}
// diet locks: a plant stays a plant
{const {w,o}=one('photo');o.h[0]=0;o.mem[0]=O.bite;prey(w,8);o.step(null);if(o.diet!==1||w.grid[13].c!==8)bad('diet lock')}
// complexity meter: recorded at divide
{const w=new N.World(16,16);Object.assign(P,{MU:0,MUEVO:0,INS:0,DEL:0,DUP:0});let u=0;while(!w.births&&u<50){w.step();u++}const o=w.grid.find(q=>q&&q.kids);if(!o||o.cxK<5||o.cxU<8||o.cxU>N.ANC_PLANT.length)bad('complexity meter '+(o&&[o.cxK,o.cxU]))}
console.log(fails?fails+' FAILURES':'ALL CHECKS PASSED');process.exit(fails?1:0);
