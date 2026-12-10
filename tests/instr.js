const A=require('../engine.js'),P=A.P;let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('FAIL',m)}};
Object.assign(P,{MU:0,INS:0,DEL:0,DUP:0});
// a 5x5 world, cleared, with hand-placed organisms
function world(){const w=new A.World(5,5,'wzcagczvfcaxgab');w.grid.fill(null);w.mm=10;return w}
function put(w,i,g){const o=new A.Org(g);o.world=w;o.i=i;o.sp=0;o.clade=0;w.grid[i]=o;return o}
const run=(o,n)=>{for(let k=0;k<n;k++)o.step(null)};
// rotate
{const w=world(),o=put(w,12,'AAB');o.face=0;run(o,3);ok(o.face===1,'rotate r,r,l -> 1 got '+o.face)}
// set-tag, look, census
{const w=world(),o=put(w,12,'mmmE');run(o,4);ok(o.tag===3,'set-tag 3 got '+o.tag);
 const q=put(w,13,'D');q.face=4;run(q,1);ok(q.R[1]===3,'look reads neighbour tag got '+q.R[1]);
 const e=put(w,0,'D');e.face=4;run(e,1);ok(e.R[1]===-1,'look empty -> -1 got '+e.R[1]);
 const c=put(w,7,'C');run(c,1);ok(c.R[1]===1,'census: tag-0 neighbours of cell 7 = 1 (cell 13 tag 0)... got '+c.R[1]);}
// send/receive
{const w=world(),a=put(w,12,'mmF'),b=put(w,13,'G');a.face=0;run(a,3);run(b,1);ok(b.R[1]===2,'send/receive 2 got '+b.R[1]);run(b,1);ok(b.R[1]===0,'empty inbox -> 0')}
// donate
{const w=world(),a=put(w,12,'H'),b=put(w,13,'a');a.face=0;a.credit=5;b.credit=0;run(a,1);ok(b.bank===5&&a.credit===0,'donate moves credit to bank')}
// directed birth
{P.FACEB=1;const w=world(),o=put(w,12,'a');o.face=2;w.birth('wzcagczvfcaxgab',w.src(o),12,false);ok(w.grid[17]&&w.grid[17].i===17,'faced birth lands at 17');P.FACEB=0}
// receptor key
ok(A.tagMatch(0,1)&&A.tagMatch(5,5)&&!A.tagMatch(0,3)&&!A.tagMatch(0,256+3),'tagMatch');
// parasites can't infect a host with a far tag
{const w=new A.World(10,10,'wzcagczvfcaxgab');for(let u=0;u<150;u++)w.step();for(const o of w.grid)if(o)o.tag=0b11110000;w.seedParasites('wzcagczvyopcufcaxgab',10);ok(!w.grid.some(o=>o&&o.para),'no seeding into far-tag hosts');
 for(const o of w.grid)if(o)o.tag=1;w.seedParasites('wzcagczvyopcufcaxgab',10);ok(w.grid.some(o=>o&&o.para),'seeding into 1-bit-away hosts')}
console.log(fails?fails+' FAILURES':'INSTRUCTION TESTS PASSED');
// world wrap off: edge cells have no neighbours past the wall
{const w=world();P.WRAP=0;const o=put(w,0,'D');o.face=4;put(w,4,'a').tag=7;run(o,1);ok(o.R[1]===-1,'no wrap: look past wall -> -1 got '+o.R[1]);
 ok(w.cell(0,4)===-1&&w.cell(0,0)===1,'no wrap cells');for(let k=0;k<50;k++){const j=w.neighbor(0);ok([1,5,6].includes(j),'no wrap neighbor '+j)}
 P.WRAP=1;o.R[1]=0;o.h[0]=0;run(o,1);ok(o.R[1]===7,'wrap: look across edge sees tag 7 got '+o.R[1])}
// evolving virulence: injected copies inherit virulence with a small change, clamped to [0,1]
{P.VIREVO=1;const w=world();const h=put(w,1,'a'),pa=new A.Org('wzcagczvyopcufcaxgab');pa.vir=0.6;pa.tag=0;let vs=[];
 for(let k=0;k<200;k++){h.para=null;w.grid.fill(null);put(w,0,'a');const t=put(w,1,'a');for(let d=0;d<25;d++)if(!w.grid[d])put(w,d,'a');w.inject('wzcagczvyopcufcaxgab',12,2,pa);for(const o of w.grid)if(o&&o.para){vs.push(o.para.vir);break}}
 const m=vs.reduce((a,b)=>a+b,0)/vs.length;ok(vs.length>100&&Math.abs(m-0.6)<0.02&&vs.every(v=>v>=0&&v<=1)&&vs.some(v=>v!==0.6),'virulence inherited with noise, mean '+m.toFixed(3)+' n '+vs.length);
 P.VIREVO=0;w.grid.fill(null);for(let d=0;d<25;d++)put(w,d,'a');w.inject('wzcagczvyopcufcaxgab',12,2,pa);for(const o of w.grid)if(o&&o.para)ok(o.para.vir===P.VIR,'fixed virulence');P.VIREVO=1}
// vertical transmission
{const w=world(),o=put(w,12,'a');const pa=new A.Org('wzcagczvyopcufcaxgab');pa.vir=0.3;o.para=pa;P.VERT=1;w.birth('wzcagczvfcaxgab',w.src(o),12,false);
 const kid=w.grid.find(q=>q&&q!==o);ok(kid&&kid.para&&kid.para.g===pa.g&&kid.para.vir===0.3&&kid.para!==pa,'vertical: child carries a copy');
 P.VERT=0;w.grid.fill(null);const o2=put(w,12,'a');o2.para=pa;w.birth('wzcagczvfcaxgab',w.src(o2),12,false);ok(!w.grid.find(q=>q&&q!==o2).para,'vertical off: child clean');P.VERT=0.5}
console.log(fails?fails+' FAILURES (wrap)':'WRAP TESTS PASSED');
