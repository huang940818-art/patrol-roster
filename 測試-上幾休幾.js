const fs=require('fs');
const code=fs.readFileSync(require('path').join(__dirname,'index.html'),'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
function fakeEl(){const e={style:{},dataset:{},classList:{add(){},remove(){},contains(){return false},toggle(){}},children:[],appendChild(c){this.children.push(c);return c},removeChild(){},remove(){},setAttribute(){},addEventListener(){},click(){},querySelectorAll(){return[]},get innerHTML(){return''},set innerHTML(v){this.children=[]},textContent:'',value:'',title:'',hidden:false,type:'',placeholder:'',inputMode:'',href:'',download:'',className:''};return e;}
const store={};global.window={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v};
global.navigator={};global.confirm=()=>true;
global.document={getElementById:()=>fakeEl(),createElement:()=>fakeEl(),createTextNode:()=>fakeEl(),querySelectorAll:()=>[],body:fakeEl()};
global.setTimeout=()=>0;global.clearTimeout=()=>{};global.Blob=function(){};global.URL={createObjectURL:()=>'',revokeObjectURL:()=>{}};
new Function(code)();
const P=window.__patrol,DB=P.DB();
DB.people=[{id:'a',name:'阿美',shift:'morning'},{id:'b',name:'小春',shift:'morning'},{id:'c',name:'阿明',shift:'evening'},{id:'d',name:'阿華',shift:'evening'}];
let fails=[];
function chk(cond,msg){ if(!cond) fails.push(msg); }
const seq=(mk,sk)=>P.monthDays(mk).map(d=>{const m=DB.months[mk];return (m.assign[d.date][sk]||'-');}).join('');
function runs(s){ return s.match(/(.)\1*/g).map(x=>x[0]+x.length); }
function brk(mk,sk){ const pool=P.poolOf(sk),days=P.monthDays(mk),m=DB.months[mk],a={};
  days.forEach(d=>a[d.date]=m.assign[d.date][sk]);
  const ph=P.leadPhase(days,sk,pool); return pool.reduce((n,p)=>n+P.patternRuns(a,p.id,days,P.patternOf(sk),ph).length,0); }
function fresh(mk,off){ P.setMonth(mk); const m=P.M(); m.off=off||{a:[],b:[],c:[],d:[]}; m.assign={}; m.locks={}; m.seed=0; P.runSchedule(true); return m; }

// 1. 晚班上三休三、沒指休：要整整齊齊 3 天一段
DB.pattern={evening:{on:3,off:3}};
let t0=Date.now();
for(let i=0;i<10;i++){ fresh('2027-01'); const r=runs(seq('2027-01','evening'));
  chk(r.slice(1,-1).every(x=>+x.slice(1)===3),'沒指休時中間有段不是 3 天：'+r.join(' '));
  chk(+r[0].slice(1)<=3 && +r[r.length-1].slice(1)<=3,'頭尾超過 3 天：'+r.join(' ')); }
console.log('1. 晚班上三休三：'+runs(seq('2027-01','evening')).join(' ')+'　（'+((Date.now()-t0)/10).toFixed(0)+' ms/次）');
console.log('   早班不指定照舊：'+runs(seq('2027-01','morning')).join(' '));

// 2. 跨月接著算：1 月排好再排 2 月，1 月底的段要接上
fresh('2027-02');
const j=seq('2027-01','evening'), f=seq('2027-02','evening');
const both=runs(j+f);
console.log('2. 1→2 月接起來：'+both.join(' '));
chk(both.slice(1,-1).every(x=>+x.slice(1)===3),'跨月接不上：'+both.join(' '));

// 3. 有指休：照樣排、只在卡住的地方破，不踩指休
const off={a:[],b:[],c:['2027-03-10','2027-03-11'],d:['2027-03-20']};
fresh('2027-03',off);
const st=P.computeStats(); const r3=runs(seq('2027-03','evening'));
console.log('3. 有指休：'+r3.join(' ')+'　沒照到的段 '+brk('2027-03','evening')+'　踩指休 '+(st.c.offBroke.length+st.d.offBroke.length)+'　最長連上 '+Math.max(st.c.maxRun,st.d.maxRun));
chk(st.c.offBroke.length+st.d.offBroke.length===0,'踩到指休');
chk(Math.max(st.c.maxRun,st.d.maxRun)<=6,'超過七休一');

// 4. 換一種排法要會換
const seen=new Set(); for(let i=0;i<8;i++){ fresh('2027-08'); seen.add(seq('2027-08','evening')); }
console.log('4. 8 次重排 → '+seen.size+' 種'); chk(seen.size>=2,'上三休三重排都一樣');

// 5. 早班上二休二（週日 4 小時）也排得整齊
DB.pattern={morning:{on:2,off:2}}; fresh('2027-05');
const r5=runs(seq('2027-05','morning')); console.log('5. 早班上二休二：'+r5.join(' '));
chk(r5.slice(1,-1).every(x=>+x.slice(1)===2),'上二休二不整齊');

console.log(fails.length?'\n✗ '+fails.join('\n✗ '):'\n✓ 全部通過');
DB.pattern={evening:{on:3,off:3}};
const off6={a:[],b:[],c:['2027-06-05','2027-06-08'],d:['2027-06-06','2027-06-15']};
fresh('2027-06',off6); const st6=P.computeStats();
console.log('6. 指休硬卡：'+runs(seq('2027-06','evening')).join(' ')+'　沒照到的段 '+brk('2027-06','evening')+'　踩指休 '+(st6.c.offBroke.length+st6.d.offBroke.length));
