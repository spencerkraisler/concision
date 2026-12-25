const B=require('../engine.js');Object.assign(B.P,{SIZE:100,BODIES:100,GRAZ:0,MU:0,MUMIN:0});
const mk=(n,k)=>JSON.stringify([0,1.6,[['L',n,1,-1,1,0],['L',2,1,-1,1,3],['M',2,1,-1,1,1]],1000,k]);
function run(k,mix){const a=mk(2,k),b=mk(4,k),w=new B.World(5,a);for(let i=0;i<99;i++)w.egg(mix&&i%2?b:a,w.rnd()*100,w.rnd()*150,null);for(let i=0;i<3000;i++)w.step();return w.eats}
console.log('distance of the two kinds',B.distance(JSON.parse(mk(2,0)),JSON.parse(mk(4,0))).toFixed(3));
console.log('copies only, limit 0:',run(0,0),'(want 0)');console.log('copies only, limit -0.1:',run(-.1,0),'(want >0)');console.log('two kinds, limit 0:',run(0,1),'(want >0)');console.log('two kinds, limit 0.5:',run(.5,1),'(want 0)');
