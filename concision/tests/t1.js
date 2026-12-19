const A=require('../engine.js');A.P.MU=0;
const anc='wzcagczvfcaxgab';const o=new A.Org(anc);let ch=null,steps=0;
while(!ch&&steps<2000){ch=o.step(null);steps++}
console.log('ancestor divides after',steps,'child',ch,'parent',o.g,'merit',o.merit);
