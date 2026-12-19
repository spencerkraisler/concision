// Each new instruction does exactly its one step of chemistry or sensing.
const N=require('../engine.js');const P=N.P,L=N.LET,O=N.OP;let fails=0;const bad=m=>{fails++;console.log('FAIL',m)};
Object.assign(P,{SPEC:0,EFF:1,CHECK:1,LIGHT:3,CMAX:12,EMAX:60});
const one=(name,setup)=>{const w=new N.World(5,5);for(let i=0;i<w.N;i++){w.grid[i]=null;w.corpse[i]=0;w.CO2[i]=5;w.O2[i]=5}
  const o=w.place(new N.Org(L[O[name]]+'zzzzzzzz'),12,5,30,0);o.face=0;o.lit=P.LIGHT;if(setup)setup(w,o);w.T0=w.totals();o.step(null);w.T1=w.totals();
  if(w.T1.C!==w.T0.C||w.T1.O!==w.T0.O)bad(name+' broke conservation');return {w,o}};
{const {w,o}=one('photo');if(o.c!==6||w.CO2[12]!==4||w.O2[12]!==6||o.e!==31||o.lit!==2)bad('photo')}
{const {w,o}=one('photo',(w,o)=>{o.lit=0});if(o.c!==5)bad('photo without light')}
{const {w,o}=one('photo',(w,o)=>{w.CO2[12]=0});if(o.c!==5)bad('photo without CO2')}
{const {w,o}=one('photo',(w,o)=>{o.c=P.CMAX});if(o.c!==P.CMAX||w.CO2[12]!==5)bad('photo at carbon cap')}
{const {w,o}=one('resp');if(o.c!==4||w.O2[12]!==4||w.CO2[12]!==6||o.e!==33)bad('resp')}
{const {w,o}=one('resp',(w,o)=>{o.e=P.EMAX});if(o.c!==5)bad('resp when full')}
{const {w,o}=one('resp',(w,o)=>{w.O2[12]=0});if(o.c!==5)bad('resp without O2')}
{const {w,o}=one('resp',(w,o)=>{o.c=1});if(o.c!==1)bad('resp at last carbon')}
{const {w,o}=one('bite',(w)=>{w.place(new N.Org('zzzzzzzz'),13,8,10,0)});if(o.c!==9||w.grid[13].c!==4)bad('bite takes carbon')}
{const {w,o}=one('bite',(w,o)=>{o.c=P.CMAX;w.place(new N.Org('zzzzzzzz'),13,8,10,0)});if(o.c!==P.CMAX||w.grid[13]||w.corpse[13]!==8||w.deaths.killed!==1||Math.abs(o.e-(30-P.EBITE-P.EKILL))>1e-9)bad('full bite kills')}
{const {w,o}=one('bite',(w,o)=>{const q=w.place(new N.Org('zzzzzzzz'),13,8,10,0);q.arm=2});if(o.c!==5||w.grid[13].c!==8||w.grid[13].arm!==1)bad('shell absorbs bite')}
{const {w,o}=one('bite',(w,o)=>{o.c=P.CMAX;const q=w.place(new N.Org('zzzzzzzz'),13,8,10,0);q.arm=1});if(!w.grid[13]||w.grid[13].arm!==0)bad('shell absorbs kill')}
{const {w,o}=one('shell');if(o.arm!==1||o.e!==30-P.ESHELL)bad('shell')}
{const {w,o}=one('shell',(w,o)=>{o.arm=P.AMAX});if(o.arm!==P.AMAX||o.e!==30)bad('shell at max')}
{const {w,o}=one('bite',(w,o)=>{o.c=P.CMAX;o.pend='wycagcyFdDECvfcaxgab';w.place(new N.Org('zzzzzzzz'),13,8,10,0)});const k=w.grid[13];if(!k||k===o||k.c!==P.CMAX||w.corpse[13]!==0||w.CO2[13]!==7)bad('child born onto the kill '+(k&&k.c))}
{const {w,o}=one('bite',(w)=>{w.place(new N.Org('zzzzzzzz'),13,3,10,0)});if(o.c!==8||w.grid[13]!==null||w.deaths.eaten!==1)bad('bite kills prey')}
{P.PRED=0;const {w,o}=one('bite',(w)=>{w.place(new N.Org('aaaaaaaa'),13,3,10,0)});P.PRED=1;if(o.c!==5||!w.grid[13])bad('bite with predation off')}
{const {w,o}=one('look',(w)=>{w.corpse[13]=1});if(o.R[1]!==2)bad('look corpse')}
{const {w,o}=one('look',(w)=>{w.place(new N.Org('aaaaaaaa'),13,3,10,0)});if(o.R[1]!==1)bad('look organism')}
{const {w,o}=one('look');if(o.R[1]!==0)bad('look empty')}
{const {w,o}=one('kin',(w,o)=>{w.place(new N.Org(o.g),13,3,10,0)});if(o.R[1]!==100)bad('kin clone '+o.R[1])}
{const {w,o}=one('kin');if(o.R[1]!==-1)bad('kin empty')}
{const {w,o}=one('self');if(o.R[1]!==5||o.R[2]!==30)bad('self')}
{const {w,o}=one('air',(w)=>{w.O2[12]=7;w.CO2[12]=9});if(o.R[1]!==7||o.R[2]!==9)bad('air')}
{P.SPEC=1;const L=n=>N.LET[N.OP[n]],a=new N.Org(L('photo').repeat(3)+'zzzzz'),b=new N.Org(L('photo')+L('bite')+'zzzzzz'),c=new N.Org(L('bite').repeat(2)+'zzzzzz');P.SPEC=0;if(a.fp!==1||b.fp!==Math.pow(0.5,P.SPECPOW)||b.fb!==Math.pow(0.5,P.SPECPOW)||c.fb!==1||c.fp!==0)bad('food skills')}
{P.EFF=0.5;const {w,o}=one('bite',(w)=>{w.place(new N.Org('zzzzzzzz'),13,8,10,0)});P.EFF=1;if(o.c!==7||w.grid[13].c!==4||w.O2[13]!==3||w.CO2[13]!==7)bad('lossy bite')}
{P.EFF=0.5;const {w,o}=one('bite',(w)=>{w.place(new N.Org('zzzzzzzz'),13,8,10,0);w.O2[13]=0});P.EFF=1;if(o.c!==7||w.grid[13].c!==6)bad('lossy bite without O2')}
{const {w,o}=one('bite',(w)=>{const q=w.place(new N.Org('zzzzzzzz'),13,8,10,0);q.thorn=2});if(Math.abs(o.e-(30-P.EBITE-2*P.THIT))>1e-9||w.grid[13].hurtU!==w.update)bad('thorns and hurt')}
{const {w,o}=one('hurt',(w,o)=>{o.hurtU=w.update-2});if(o.R[1]!==1)bad('hurt recent')}
{const {w,o}=one('hurt');if(o.R[1]!==0)bad('hurt never')}
{const {w,o}=one('send',(w,o)=>{o.R[1]=42;w.place(new N.Org('zzzzzzzz'),13,3,10,0)});if(w.grid[13].inbox[0]!==42)bad('send')}
{const {w,o}=one('recv',(w,o)=>{o.inbox=[7,8]});if(o.R[1]!==7||o.inbox.length!==1)bad('recv')}
{const {w,o}=one('coat',(w)=>{w.place(new N.Org('zzzzzzzz'),13,3,10,0)});if(w.grid[13].arm!==1||o.e!==30-P.ESHELL||o.arm!==0)bad('coat')}
{const {w,o}=one('thorn');if(o.thorn!==1||o.e!==30-P.ETHORN)bad('thorn')}
{const {w,o}=one('far');if(!o.far)bad('far flag');o.pend='wycagcyBvfcaxgab';o.c=10;o.face=0;w.place2(o);const k=w.grid[14];if(!k||k===o||o.far||w.grid[13])bad('far child lands 2 away')}
{const w=new N.World(5,5);w.grid[12]=null;const o=w.place(new N.Org('zzzzzzzzz'),12,5,30,0);for(let d=0;d<8;d++)w.place(new N.Org('zzzzzzzz'),w.cell(12,d),3,30,0);w.T0=w.totals();o.born=-1;w.step();if(o.lit!==Math.max(1,P.LIGHT-Math.floor(8/P.SHADE)))bad('shading lit '+o.lit)}
{const w=new N.World(5,5);const a=new N.Org('zz'),b=new N.Org('zz');a.key=0b1111;b.sig=0b1100;const m=w.match(a,b);if(Math.abs(m-Math.pow(6/8,P.MATCHPOW))>1e-12)bad('match '+m)}
{const {w,o}=one('bite',(w,o)=>{o.key=255;w.place(new N.Org('zzzzzzzz'),13,8,10,0)});if(o.c!==5||w.grid[13].c!==8)bad('bite misses on opposite key')}
{const {w,o}=one('pump');if(w.CO2[12]!==5+P.PUMPN||w.CO2[13]!==5-P.PUMPN||o.e!==30-P.EPUMP)bad('pump CO2')}
{const w=new N.World(5,5);for(let i=0;i<w.N;i++){w.grid[i]=null;w.CO2[i]=5;w.O2[i]=5}const o=w.place(new N.Org(N.LET[N.OP.pump]+'czzzzzz'),12,5,30,0);o.face=0;w.T0=w.totals();o.step(null);if(w.O2[12]!==5+P.PUMPN||w.O2[13]!==5-P.PUMPN||w.CO2[12]!==5)bad('pump O2')}
{const {w,o}=one('ferm');let dumped=0;for(let i=0;i<w.N;i++)dumped+=w.corpse[i];if(o.c!==4||dumped!==1||o.e!==30+P.EFERM||w.O2[12]!==5)bad('ferm')}
{const {w,o}=one('unbond',(w,o)=>{const q=w.place(new N.Org('zzzzzzzz'),13,3,10,0);w.link(o,0,q)});if(o.bonds||w.grid[13].bonds)bad('unbond')}
{const {w,o}=one('nbond',(w,o)=>{const q=w.place(new N.Org('zzzzzzzz'),13,3,10,0);w.link(o,0,q);const r=w.place(new N.Org('zzzzzzzz'),7,3,10,0);w.link(o,6,r)});if(o.R[1]!==2)bad('nbond '+o.R[1])}
{const {w,o}=one('stick');if(!o.stick)bad('stick flag');o.pend='wycagcyBvfcaxgab';o.c=10;o.face=0;w.place2(o);const k=w.grid[13];if(!k||!(o.bonds&1)||!(k.bonds&(1<<4))||o.stick)bad('stick births bonded')}
{const w=new N.World(5,5);for(let i=0;i<w.N;i++)w.grid[i]=null;const a=w.place(new N.Org('zzzzzzzz'),12,5,40,0),b=w.place(new N.Org('zzzzzzzz'),13,5,10,0);w.link(a,0,b);w.share();if(Math.abs(a.e-32.5)>1e-9||Math.abs(b.e-17.5)>1e-9)bad('share');w.die(b,'age');if(a.bonds)bad('death clears bond')}
{const {w,o}=one('stick',(w,o)=>{o.R[1]=7});o.pend='wycagcyBvfcaxgab';o.c=10;o.face=0;w.place2(o);const k=w.grid[13];if(!k||k.fate!==7)bad('stick passes fate')}
{const {w,o}=one('fate',(w,o)=>{o.fate=5});if(o.R[1]!==5)bad('fate')}
console.log(fails?fails+' FAILURES':'ALL CHECKS PASSED');process.exit(fails?1:0);
