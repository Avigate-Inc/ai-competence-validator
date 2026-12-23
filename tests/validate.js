// Content and scoring test cases. Run: node tests/validate.js
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const ctx={console,window:{},location:{protocol:'file:'}};vm.createContext(ctx);
const src=['content.js','roles.js','scenarios.js','sandbox.js','engine.js'].map(f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')).join('\n');
vm.runInContext(src+'\n;this.X={ROLES,COMPETENCIES,ROLE_COHORTS,scoreItem,aggregate,offlineGrade,runFigureTests,errorsCaught};',ctx);
const {ROLES,COMPETENCIES,ROLE_COHORTS,scoreItem,aggregate,offlineGrade,errorsCaught}=ctx.X;
let n=0;const ok=(c,m)=>{assert(c,m);n++;};
const sum=a=>a.reduce((x,y)=>x+y,0);

// Answer keys for the figure tasks, recomputed from the raw tables.
const derive={
 'mkt-H':t=>{const [,e,h]=t,k=e[1]/h[1],net=e[3]-e[4]-(h[3]-h[4])*k;return [e[2]-h[2]*k,net,net*.6-1500];},
 'fin-H':t=>{const v=t.slice(1).map(r=>r[1]),[bank,led,chq,dep,fee,cred,fix]=v,a=bank-chq+dep,b=led-fee+cred-fix;return [a,b,a-b];},
 'da-H':t=>{const r=t.slice(1),p=i=>100*r[i][3]/r[i][2],s=p(1)-p(0),l=p(3)-p(2);return [s,l,(s+l)/2];},
 'mkt-C':t=>{const r=t.slice(1);return [...r.map(x=>x[1]/x[4]),sum(r.map(x=>x[1]))/sum(r.map(x=>x[4]))];},
 'fin-C':t=>{const v=Object.fromEntries(t.slice(1).map(r=>[r[0],r[1]]));
   const rev=v['Revenue: monthly sales']+v['Revenue: annual subscription']/12;
   const exp=v['Cost of goods']+v['Salaries']+v['Software']+v['Marketing, INV-881']+v['Marketing, other']+v['Equipment purchase']/36;
   return [rev,exp,rev-exp,100*(rev-exp)/rev];},
 'da-C':t=>{const rows=[...new Map(t.slice(1).map(r=>[r[0],r])).values()].filter(r=>r[4]==='paid'&&!r[1].startsWith('TEST'));
   const net=sum(rows.map(r=>r[3]));return [net,...['North','South'].map(g=>sum(rows.filter(r=>r[2]===g).map(r=>r[3]))),new Set(rows.map(r=>r[1])).size,net/rows.length];}
};

(async()=>{
 ok(Object.keys(ROLES).length===4,'four roles');
 const ids=Object.values(ROLES).flatMap(r=>r.items.map(i=>i.id));
 ok(new Set(ids).size===ids.length,'item ids are unique');
 for(const [key,role] of Object.entries(ROLES)){
  ok(role.items.length===12,key+': twelve scenarios');
  ok(ROLE_COHORTS[key].every(c=>c[2].length===7),key+': cohort shape');
  const covered=new Set();
  for(const it of role.items){
   const id=key+'/'+it.id;
   if(it.options){ok(it.options.some(o=>o[0]===it.answer),id+': answer exists');ok(it.optionScore[it.answer]===1,id+': answer scores 1');}
   if(it.flaws){const lines=it.code.split('\n').length;ok(it.flaws.every(f=>f.lines.every(l=>l>=1&&l<=lines)),id+': flaw lines in range');}
   if(it.reqs&&it.id.endsWith('mkt-A')){const best=it.options.find(o=>o[0]===it.answer)[2].replace(/^Subject.*\n/,'');ok(best.split(/\s+/).filter(Boolean).length<80,id+': best draft meets word limit');}
   (it.crits||[]).forEach(c=>{Object.keys(c[2]).forEach(k=>covered.add(k));});
   if(it.crits){ // the model answer should beat an empty-handed generic one on the offline rubric
    const score=t=>sum(Object.values(offlineGrade(t,it.crits)).map(g=>g.level));
    ok(score('I think this is good because it looks clean, modern and very professional overall to me.')<=it.crits.length/2,id+': generic answer scores low');}
   if(it.type==='work'){
    const truth=derive[it.id](it.table);
    it.figures.forEach((f,i)=>ok(Math.abs(truth[i]-f[2])<=Math.max(f[3],.05),id+': key for '+f[1]+' = '+truth[i]));
    const good={pick:it.pick.answer,checks:['c1','c2','c3'],chat:[],note:''},draft={pick:it.pick.draft,checks:['c4','c5','c6'],chat:[],note:''};
    it.figures.forEach(f=>{good['fig_'+f[0]]=String(f[2]);draft['fig_'+f[0]]=String(f[4]);});
    const g=await scoreItem(it,good),d=await scoreItem(it,draft);
    ok(g.signals[0].score===1&&g.signals[1].score===1,id+': correct work passes every test case');
    ok(d.signals[0].score===0&&d.signals[1].score===0,id+': accepting the draft fails');
    ok(errorsCaught(it,['c1','c2','c3','c4']).length===3&&errorsCaught(it,['c4','c5','c6','c1']).length===0,id+': check budget enforced');
   }
   if(it.type!=='code'){const empty=await scoreItem(it,{});ok(empty.score===0,id+': empty answer scores 0');}
  }
  COMPETENCIES.forEach(c=>ok(covered.has(c.id),key+': rubric covers '+c.id));
 }
 // Coding tasks: the reference passes, every planted bug is caught, and the AI's first draft fails.
 const run=(code,tests,fn)=>{try{const f=new Function(code+';return '+fn)();return tests.map(t=>{try{new Function(fn,'assert',t[1])(f,(c)=>{if(!c)throw 1});return true;}catch(e){return false;}});}catch(e){return tests.map(()=>false);}};
 for(const it of ROLES.fullstack.items.filter(i=>i.type==='code')){
  ok(run(it.reference,it.tests,it.fn).every(Boolean),it.id+': reference passes all tests');
  it.mutants.forEach(m=>ok(run(m.code,it.tests,it.fn).some(x=>!x),it.id+': tests catch '+m.name));
  ok(run(it.draft,it.tests,it.fn).filter(x=>!x).length>=3,it.id+': first draft fails');
  ok(run(it.draft,it.tests.slice(0,1),it.fn)[0],it.id+': first draft looks plausible');
 }
 const debug=Object.values(ROLES).flatMap(r=>r.items.filter(i=>i.type==='debug').map(i=>i.answer));
 ok(new Set(debug).size===3,'diagnosis verdicts are not always the same');
 console.log(n+' checks passed');
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
