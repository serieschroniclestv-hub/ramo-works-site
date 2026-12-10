// Independent re-computation from the raw season arrays in the page.
const fs=require('fs');const html=fs.readFileSync(process.argv[2],'utf8');
const src=html.slice(html.indexOf('var POSS='),html.indexOf('var state='));
eval(src.replace('var ATHLETES','globalThis.ATHLETES'));
const pro=a=>a.seasons.filter(s=>!s.lvl.startsWith('NCAA'));
function base(P,n,a){const v=[];for(let i=n-1;i>=0&&v.length<3;i--)if(!P[i].inj&&P[i].s[0]>0&&P[i].gp>=(P[i].ps||Infinity)*0.5)v.push(P[i].s[0]);return v.reduce((m,x)=>m+x,0)/v.length}
const med=a=>{a=[...a].sort((x,y)=>x-y);return a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2};
for(const id of ['curry','clark','mahomes','lebron','messi']){
 const a=ATHLETES.find(x=>x.id===id),P=pro(a),n=P.length,b=base(P,n,a);
 const real=ATHLETES.filter(c=>c.real&&c.id!==id&&pro(c).length>n);const same=real.filter(c=>c.sport===a.sport);const pool=same.length>=3?same:real;
 const r=pool.filter(c=>base(pro(c),n,c)&&pro(c)[n]).map(c=>[c.name,pro(c)[n].s[0]/base(pro(c),n,c)]);
 console.log(id,'n=',n,'base=',b.toFixed(2),'pool=',pool.map(c=>c.name).join('/'),'next median=',r.length?(b*med(r.map(x=>x[1]))).toFixed(2):'none', r.map(x=>x[0]+':'+(x[1]*100).toFixed(0)+'%').join(' '));
}
